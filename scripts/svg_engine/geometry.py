"""Deliberately restricted path grammar and transformed geometry bounds.

Supports the bounded M/L/H/V/Q/T/C/A/Z subset (relative or absolute).
Reject unsupported commands instead of guessing how a renderer interprets them.
"""
from __future__ import annotations
import math
import re
import xml.etree.ElementTree as ET

NUMBER = r"[+-]?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:[eE][+-]?[0-9]+)?"
TOKEN = re.compile(rf"[A-Za-z]|{NUMBER}")
ARITY = {"M": 2, "L": 2, "H": 1, "V": 1, "Q": 4, "T": 2, "C": 6, "A": 7, "Z": 0}
Point = tuple[float, float]
Matrix = tuple[float, float, float, float, float, float]
IDENTITY: Matrix = (1, 0, 0, 1, 0, 0)


def validate_path(value: str) -> list[tuple[str, tuple[float, ...]]]:
    tokens = []
    end = 0
    previous = ""
    for match in TOKEN.finditer(value):
        token = match.group()
        gap = value[end:match.start()]
        if not re.fullmatch(r"[ \t\r\n]*(?:,[ \t\r\n]*)?", gap) or ("," in gap and (not previous or previous.isalpha() or token.isalpha())):
            raise ValueError("Invalid path separator")
        tokens.append(token)
        previous = token
        end = match.end()
    if value[end:].strip(" \t\r\n") or not tokens or tokens[0] not in {"M", "m"} or len(tokens) > 8192:
        raise ValueError("Invalid or oversized path")
    result = []
    i = 0
    command = ""
    while i < len(tokens):
        if tokens[i].isalpha():
            command = tokens[i]
            i += 1
        key = command.upper()
        if key not in ARITY:
            raise ValueError(f"Unsupported path command: {command}")
        n = ARITY[key]
        args = tokens[i:i+n]
        if len(args) != n or any(not re.fullmatch(NUMBER, x) for x in args):
            raise ValueError(f"Incomplete path command: {command}")
        numbers = tuple(float(x) for x in args)
        if any(not math.isfinite(x) or abs(x) > 10000 for x in numbers):
            raise ValueError("Path coordinate out of range")
        if key == "A" and (any(r != 0 and r < 1e-6 for r in numbers[:2]) or args[3] not in {"0", "1"} or args[4] not in {"0", "1"}):
            raise ValueError("Invalid elliptical arc radii or flags")
        result.append((command, numbers))
        i += n
        if key == "M":
            command = "l" if command == "m" else "L"
        elif key == "Z":
            command = ""
    if not any(c.upper() not in {"M", "Z"} for c, _ in result):
        raise ValueError("Path contains no drawing command")
    return result


def multiply(a: Matrix, b: Matrix) -> Matrix:
    x,y,z,w,u,v = a
    p,q,r,s,t,k = b
    return x*p+z*q, y*p+w*q, x*r+z*s, y*r+w*s, x*t+z*k+u, y*t+w*k+v


def apply(m: Matrix, point: Point) -> Point:
    a,b,c,d,e,f = m
    x,y = point
    return a*x+c*y+e, b*x+d*y+f


def transform(value: str) -> Matrix:
    m = IDENTITY
    for kind,args in re.findall(r"(translate|scale|rotate)\(([^()]*)\)", value):
        x,*rest = map(float,args.split())
        if kind == "translate":
            step = (1,0,0,1,x,rest[0] if rest else 0)
        elif kind == "scale":
            step = (x,0,0,rest[0] if rest else x,0,0)
        else:
            s,c = math.sin(math.radians(x)),math.cos(math.radians(x))
            step = (c,s,-s,c,0,0)
            if rest:
                p,q = rest
                step = multiply(multiply((1,0,0,1,p,q),step),(1,0,0,1,-p,-q))
        m = multiply(m,step)
    return m


def extrema(points: list[Point]) -> list[Point]:
    # Exact coordinate extrema for linear, quadratic and cubic Bezier segments.
    ts = {0.0, 1.0}
    for coord in (0,1):
        p = [v[coord] for v in points]
        if len(p)==3:
            a = p[0]-2*p[1]+p[2]
            if a: ts.add((p[0]-p[1])/a)
        elif len(p)==4:
            a,b,c = -p[0]+3*p[1]-3*p[2]+p[3], 2*(p[0]-2*p[1]+p[2]), p[1]-p[0]
            if abs(a)<1e-12:
                if b: ts.add(-c/b)
            elif b*b-4*a*c>=0:
                d=math.sqrt(b*b-4*a*c)
                ts.update(((-b+d)/(2*a),(-b-d)/(2*a)))
    out=[]
    for t in ts:
        if 0<=t<=1:
            p=points[:]
            while len(p)>1:
                p=[((1-t)*a[0]+t*b[0],(1-t)*a[1]+t*b[1]) for a,b in zip(p,p[1:])]
            out.append(p[0])
    return out


def arc_extrema(start: Point, end: Point, args: tuple[float, ...], m: Matrix) -> list[Point]:
    """SVG endpoint-to-center arc conversion, then affine extrema on the swept interval."""
    rx, ry, rotation, large, sweep = args[:5]
    if start == end or not rx or not ry:
        return [apply(m, start), apply(m, end)]
    phi = math.radians(rotation % 360)
    cp, sp = math.cos(phi), math.sin(phi)
    dx, dy = (start[0]-end[0])/2, (start[1]-end[1])/2
    x, y = cp*dx+sp*dy, -sp*dx+cp*dy
    scale = math.hypot(x/rx, y/ry)
    if scale > 1:
        rx *= scale
        ry *= scale
    u, v = x/rx, y/ry
    norm = u*u+v*v
    if norm == 0 or not math.isfinite(norm):
        raise ValueError("Degenerate arc")
    k = math.sqrt(max(0.0, (1-norm)/norm)) * (-1 if large == sweep else 1)
    cxp, cyp = k*rx*v, -k*ry*u
    cx = cp*cxp-sp*cyp+(start[0]+end[0])/2
    cy = sp*cxp+cp*cyp+(start[1]+end[1])/2
    theta = math.atan2((y-cyp)/ry,(x-cxp)/rx)
    end_angle = math.atan2((-y-cyp)/ry,(-x-cxp)/rx)
    delta = (end_angle-theta) % (2*math.pi) if sweep else -((theta-end_angle) % (2*math.pi))
    a,b,c,d,_,_=m
    center = apply(m,(cx,cy))
    cos_vec = (rx*(a*cp+c*sp),rx*(b*cp+d*sp))
    sin_vec = (ry*(-a*sp+c*cp),ry*(-b*sp+d*cp))
    points = [apply(m,start),apply(m,end)]
    for i in (0,1):
        angle = math.atan2(sin_vec[i],cos_vec[i])
        for t in (angle, angle+math.pi):
            distance = (t-theta) % (2*math.pi) if sweep else (theta-t) % (2*math.pi)
            if distance <= abs(delta)+1e-12:
                points.append(tuple(center[j]+cos_vec[j]*math.cos(t)+sin_vec[j]*math.sin(t) for j in (0,1)))
    return points


def path_points(value: str,m: Matrix) -> list[Point]:
    pos=start=(0.0,0.0)
    previous_control=None
    result=[]
    for command, n in validate_path(value):
        key=command.upper()
        relative=command.islower()
        def point(x: float,y: float) -> Point:
            return (x+pos[0],y+pos[1]) if relative else (x,y)
        control=previous_control
        previous_control=None
        if key=="M":
            pos=start=point(*n)
            continue
        if key=="A":
            end=point(n[5],n[6])
            result.extend(arc_extrema(pos,end,n,m))
            pos=end
            continue
        if key=="Z":
            segment=[pos,start]
        elif key=="H":
            segment=[pos,(pos[0]+n[0] if relative else n[0],pos[1])]
        elif key=="V":
            segment=[pos,(pos[0],pos[1]+n[0] if relative else n[0])]
        elif key=="T":
            previous_control=(2*pos[0]-control[0],2*pos[1]-control[1]) if control is not None else pos
            segment=[pos,previous_control,point(*n)]
        else:
            segment=[pos]+[point(n[i],n[i+1]) for i in range(0,len(n),2)]
            if key=="Q":
                previous_control=segment[1]
        result.extend(extrema([apply(m,p) for p in segment]))
        pos=segment[-1]
    return result


def validate_bounds(root: ET.Element) -> None:
    width,height=float(root.attrib["width"]),float(root.attrib["height"])
    def visit(node: ET.Element,m: Matrix):
        m=multiply(m,transform(node.get("transform","")))
        if any(not math.isfinite(v) or abs(v)>1e6 for v in m) or m[0]*m[3]-m[1]*m[2] == 0:
            raise ValueError("Composed transform outside bounds")
        tag=node.tag.split("}")[-1]
        if tag=="path":
            points=path_points(node.attrib["d"],m)
        elif tag in {"circle","ellipse"}:
            a,b,c,d,_,_=m
            x,y=apply(m,(float(node.attrib["cx"]),float(node.attrib["cy"])))
            rx=float(node.get("r") or node.attrib["rx"])
            ry=float(node.get("r") or node.attrib["ry"])
            dx,dy=math.hypot(a*rx,c*ry),math.hypot(b*rx,d*ry)
            points=[(x-dx,y-dy),(x+dx,y+dy)]
        else:
            for child in node: visit(child,m)
            return
        stroke=float(node.attrib["stroke-width"])/2 if node.attrib["stroke"]!="none" else 0
        # Conservative stroke allowance, including square caps and miter joins.
        factor=4 if tag=="path" and node.get("stroke-linejoin","miter")=="miter" else 1
        if node.get("stroke-linecap")=="square": factor=max(factor,math.sqrt(2))
        a,b,c,d,_,_=m
        dx,dy=stroke*factor*math.hypot(a,c),stroke*factor*math.hypot(b,d)
        if not points or any(not math.isfinite(x) or not math.isfinite(y) or x-dx<0 or y-dy<0 or x+dx>width or y+dy>height for x,y in points):
            raise ValueError("Geometry or stroke outside canvas")
    visit(root,IDENTITY)
