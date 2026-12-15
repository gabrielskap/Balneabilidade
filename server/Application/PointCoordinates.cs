using Balneabilidade.Domain;

namespace Balneabilidade.Application;

internal static class PointCoordinates
{
    public static (CoordinateInput Input, double Latitude, double Longitude) Validate(CoordinateInput? value)
    {
        if (value is { Kind: "LAT_LONG", Latitude: >= -90 and <= 90, Longitude: >= -180 and <= 180 })
        {
            var latitude = Math.Round(value.Latitude.Value, 6);
            var longitude = Math.Round(value.Longitude.Value, 6);
            return (new("LAT_LONG", latitude, longitude, null, null, null), latitude, longitude);
        }
        if (value is not { Kind: "UTM", Zone: 22 or 23, Easting: >= 100_000 and <= 900_000, Northing: >= 0 and <= 10_000_000 } ||
            decimal.Round(value.Easting.Value, 3) != value.Easting || decimal.Round(value.Northing.Value, 3) != value.Northing)
            throw new WorkflowException("Informe latitude e longitude válidas ou UTM E, N e fuso 22/23, no datum SIRGAS 2000.");
        var (lat, lon) = InverseUtm((double)value.Easting.Value, (double)value.Northing.Value, value.Zone.Value);
        if (lat is < -80 or > 0.000001 || !double.IsFinite(lat) || !double.IsFinite(lon))
            throw new WorkflowException("Coordenada fora do domínio da projeção UTM no hemisfério sul.");
        return (new("UTM", null, null, value.Easting, value.Northing, value.Zone), Math.Round(lat, 6), Math.Round(lon, 6));
    }

    // Inverse Transverse Mercator, GRS 80 (SIRGAS 2000), with southern false northing.
    private static (double Latitude, double Longitude) InverseUtm(double easting, double northing, int zone)
    {
        const double axis = 6_378_137;
        const double inverseFlattening = 298.257222101;
        const double scale = 0.9996;
        const double flattening = 1 / inverseFlattening;
        const double eccentricity = flattening * (2 - flattening);
        const double prime = eccentricity / (1 - eccentricity);
        var e1 = (1 - Math.Sqrt(1 - eccentricity)) / (1 + Math.Sqrt(1 - eccentricity));
        var arc = (northing - 10_000_000) / scale;
        var mu = arc / (axis * (1 - eccentricity / 4 - 3 * Math.Pow(eccentricity, 2) / 64 - 5 * Math.Pow(eccentricity, 3) / 256));
        var foot = mu + (3 * e1 / 2 - 27 * Math.Pow(e1, 3) / 32) * Math.Sin(2 * mu)
            + (21 * e1 * e1 / 16 - 55 * Math.Pow(e1, 4) / 32) * Math.Sin(4 * mu)
            + 151 * Math.Pow(e1, 3) / 96 * Math.Sin(6 * mu)
            + 1097 * Math.Pow(e1, 4) / 512 * Math.Sin(8 * mu);
        var cosine = Math.Cos(foot);
        var tangent = Math.Tan(foot);
        var t = tangent * tangent;
        var c = prime * cosine * cosine;
        var curvature = 1 - eccentricity * Math.Pow(Math.Sin(foot), 2);
        var meridian = axis * (1 - eccentricity) / Math.Pow(curvature, 1.5);
        var normal = axis / Math.Sqrt(curvature);
        var d = (easting - 500_000) / (normal * scale);
        var lat = foot - normal * tangent / meridian * (d * d / 2
            - (5 + 3 * t + 10 * c - 4 * c * c - 9 * prime) * Math.Pow(d, 4) / 24
            + (61 + 90 * t + 298 * c + 45 * t * t - 252 * prime - 3 * c * c) * Math.Pow(d, 6) / 720);
        var lon = (d - (1 + 2 * t + c) * Math.Pow(d, 3) / 6
            + (5 - 2 * c + 28 * t - 3 * c * c + 8 * prime + 24 * t * t) * Math.Pow(d, 5) / 120) / cosine;
        return (lat * 180 / Math.PI, zone * 6 - 183 + lon * 180 / Math.PI);
    }
}
