namespace Balneabilidade.Application;

public record OverviewBulletin(Guid Id, string Code, string Type, string Status, DateOnly End, BulletinPeriod? OwnPeriod,
    DateTimeOffset? PublishedAt, bool ChecklistComplete, int Revision)
{
    public static OverviewBulletin From(Bulletin bulletin) => new(bulletin.Id, bulletin.Code, bulletin.Type, bulletin.Status,
        bulletin.End, bulletin.OwnPeriod, bulletin.PublishedAt,
        bulletin.Checklist is { SamplesChecked: true, ClassificationsChecked: true, ReadyForPortal: true }, bulletin.Revision);
}

public record OperationalOverview(int ActivePoints, int GeoreferencedPoints, int Municipalities, DateOnly CycleStart, DateOnly CycleEnd,
    int CycleResults, int ApprovedResults, int ImportIssues, int PendingBatches, int UnresolvedDuplicates,
    int NewWeeklyPointsWithoutHistory, int? FlagsToConfirm, int? FlagDivergences, OverviewBulletin? Draft, OverviewBulletin? CyclePublication,
    OverviewBulletin? LatestPublication)
{
    public static OperationalOverview Read(OfficeState state, DateOnly today, bool canViewFlags)
    {
        var points = state.Points.Where(p => p.Active).ToArray();
        var draft = state.Bulletins.Where(b => b.Status is "EM_REVISAO" or "APROVADO" or "EM_CORRECAO")
            .OrderByDescending(b => b.CreatedAt).ThenByDescending(b => b.Revision).FirstOrDefault();
        var end = draft?.OwnPeriod?.End ?? draft?.End ?? BulletinPreparation.LastSunday(today);
        var start = end.AddDays(-6);
        var latest = Workflow.Current(state);
        var published = state.Bulletins.Where(b => b.Status == "PUBLICADO" && (b.OwnPeriod?.End ?? b.End) == end)
            .OrderByDescending(b => b.PublishedAt).ThenByDescending(b => b.Revision).FirstOrDefault();
        var comparisons = SampleRecords.Comparisons(state).ToArray();
        var batches = state.Batches.Where(b => b.Status is not ("REJEITADO" or "REPROCESSADO")).ToArray();
        var results = batches.SelectMany(b => b.AutoLabRows is null ? b.Samples
                : b.Status == "APROVADO" ? [] : b.AutoLabRows.Select(r => r.Result.Sample))
            .Count(s => s.CollectedOn >= start && s.CollectedOn <= end)
            + comparisons.SelectMany(g => g).Count(r => r.Sample.CollectedOn >= start && r.Sample.CollectedOn <= end);
        var approved = Workflow.Approved(state).ToArray();
        var previouslyPublished = BulletinPreparation.PublishedPoints(state);
        var collectionDates = approved.Where(s => s.CollectedOn >= end.AddDays(-34) && s.CollectedOn <= end)
            .ToLookup(s => s.PointCode, s => s.CollectedOn);
        var pointsWithoutHistory = points.Count(p => p.Registration?.Frequency != "MENSAL" && !previouslyPublished.Contains(p.Code) &&
            collectionDates[p.Code].Distinct().Take(5).Count() < 5);
        var georeferenced = points.Count(p => p.Latitude is >= -90 and <= 90 && p.Longitude is >= -180 and <= 180 &&
            (p.Latitude != 0 || p.Longitude != 0));
        var flags = canViewFlags ? state.Flags.Where(f => f.BulletinId == latest?.Id).ToArray() : null;

        return new(points.Length, georeferenced, points.Select(p => p.Municipality).Distinct(StringComparer.OrdinalIgnoreCase).Count(),
            start, end, results, approved.Count(s => s.CollectedOn >= start && s.CollectedOn <= end),
            batches.Where(b => b.Status == "INCONSISTENTE").Sum(b => b.Issues.Length),
            batches.Count(b => b.Status == "PENDENTE"),
            comparisons.Count(g => SampleRecords.HasDistinctResults(g) && SampleRecords.Preferred(g) is null),
            pointsWithoutHistory,
            flags?.Count(f => f.UpdatedAt is null || f.Installed is null),
            flags?.Count(f => f.Installed is not null && f.Installed != f.Expected),
            draft is null ? null : OverviewBulletin.From(draft),
            published is null ? null : OverviewBulletin.From(published),
            latest is null ? null : OverviewBulletin.From(latest));
    }
}
