#!/usr/bin/env python3
"""Print the sun's compass direction and height for a place and time.

Usage: python3 sun.py LAT LON 2026-03-14T09:30+00:00
East longitudes are positive. The time must carry its UTC offset.
"""
import sys
from datetime import datetime
from math import asin, atan2, cos, degrees, radians, sin, tan


def sun(lat, lon, when):
    n = when.timestamp() / 86400 + 2440587.5 - 2451545
    g = radians(357.528 + 0.9856003 * n)
    ecl = radians(280.46 + 0.9856474 * n + 1.915 * sin(g) + 0.02 * sin(2 * g))
    tilt = radians(23.439)
    dec = asin(sin(tilt) * sin(ecl))
    ra = atan2(cos(tilt) * sin(ecl), cos(ecl))
    hour = radians((18.697374558 + 24.06570982441908 * n) * 15 + lon) - ra
    p = radians(lat)
    height = asin(sin(p) * sin(dec) + cos(p) * cos(dec) * cos(hour))
    azimuth = atan2(-sin(hour), tan(dec) * cos(p) - sin(p) * cos(hour))
    return degrees(azimuth) % 360, degrees(height)


if __name__ == "__main__":
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    when = datetime.fromisoformat(sys.argv[3].replace("Z", "+00:00"))
    if when.tzinfo is None:
        sys.exit("Add the UTC offset to the time, for example 2026-03-14T09:30+00:00")
    azimuth, height = sun(float(sys.argv[1]), float(sys.argv[2]), when)
    print(f"azimuth {azimuth:.1f} degrees, height {height:.1f} degrees" + (" (below the horizon)" if height < -0.8 else ""))
