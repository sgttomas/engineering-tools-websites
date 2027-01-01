"""Check the VI-A4 display table by numerical unit-load integration.

This recomputes the public bending-only hand reference, not a SWBPIPE solve.
Basis and scope are documented in reviews/design-survey.md.
"""
from math import cos, pi, sin
from pathlib import Path
import json
import re

ROOT = Path(__file__).resolve().parents[1]
E = 200e9
DIAMETER, WALL = 0.2191, 0.00818
EI = E * pi * (DIAMETER**4 - (DIAMETER - 2*WALL)**4) / 64
THERMAL_STRAIN = 12e-6 * 150
RADIUS, LEG_1, LEG_2 = 0.5, 3.0, 4.0
XB, YB = RADIUS + LEG_2, LEG_1 + RADIUS


def solve3(matrix, rhs):
    """Partial pivoting on a three-equation flexibility system."""
    rows = [row + [value] for row, value in zip(matrix, rhs)]
    for i in range(3):
        pivot = max(range(i, 3), key=lambda j: abs(rows[j][i]))
        rows[i], rows[pivot] = rows[pivot], rows[i]
        rows[i] = [x / rows[i][i] for x in rows[i]]
        for j in range(3):
            if j != i:
                rows[j] = [x - rows[j][i] * y for x, y in zip(rows[j], rows[i])]
    return [row[-1] for row in rows]


def integrate(k, n=256):
    """Composite Simpson quadrature on both legs and the quarter circle."""
    matrix = [[0.] * 3 for _ in range(3)]
    vertical = [0.] * 3
    for j in range(n + 1):
        u = j/n
        weight = (1 if j in (0, n) else 4 if j % 2 else 2) / (3*n)
        theta = pi*u/2
        for x, y, length, before_t2 in [
            (0, LEG_1*u, LEG_1, True),
            (RADIUS*(1-cos(theta)), LEG_1+RADIUS*sin(theta), k*RADIUS*pi/2, True),
            (RADIUS+LEG_2*u, YB, LEG_2, False),
        ]:
            unit = (y-YB, XB-x, 1)
            for a in range(3):
                factor = weight*length*unit[a]/EI
                for b in range(3):
                    matrix[a][b] += factor*unit[b]
                if before_t2:
                    vertical[a] += factor*(RADIUS-x)
    hb, vb, mb = solve3(matrix, [-THERMAL_STRAIN*XB, -THERMAL_STRAIN*YB, 0])
    ma = -mb - XB*vb + YB*hb
    uy = THERMAL_STRAIN*YB + sum(j*v for j, v in zip(vertical, (hb, vb, mb)))
    return -hb, -vb, ma, 1000*uy


if __name__ == '__main__':
    source = (ROOT/'org/assets/verification.js').read_text()
    table = source.split('const bendReference = ', 1)[1].split(';', 1)[0]
    table = re.sub(r'//.*', '', table)
    rows = json.loads(re.sub(r',\s*]', ']', table))
    if [row[0] for row in rows] != [1, 5, 10, 20]:
        raise ValueError('Unexpected flexibility cases')
    for k, *row in rows:
        values = integrate(k)
        errors = [abs(a-b)/abs(b) for a, b in zip(values, row)]
        if len(row) != 4 or max(errors) > 1e-8:
            raise ValueError((k, values, row))
        print(f'k={k:2d}   max relative difference from reference table {max(errors):.3g}')
    ux_mm = -1000*THERMAL_STRAIN*LEG_2
    if f'{-ux_mm:.3f} mm ←' not in source:
        raise ValueError('Horizontal movement differs from the thermal identity')
    print(f'T2 horizontal motion {ux_mm:+.3f} mm')
