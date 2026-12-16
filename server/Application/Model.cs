using Balneabilidade.Domain;

namespace Balneabilidade.Application;

public record Batch(Guid Id, DateTimeOffset CreatedAt, string CreatedBy, Sample[] Samples, string[] Issues, string Status, string? SourceCsv,
    AutoLabStage[]? AutoLabRows = null, ImportIssue[]? IssueDetails = null, AutoLabInput[]? AutoLabSource = null);
public record BulletinPoint(Point Point, Classification Classification, Guid? InheritedFrom = null, string? SourceMark = null,
    Sample[]? FiveSamples = null, BulletinPeriod? CalculatedPeriod = null, ClassificationRule[]? CriteriaSnapshot = null,
    string? EngineVersion = null);
public record ReviewChecklist(bool SamplesChecked, bool ClassificationsChecked, bool ReadyForPortal);
public record PublicationActivity(Guid Id, string Title, bool Blocking, string Responsible, DateTimeOffset? CompletedAt = null, string? CompletedBy = null,
    Guid[]? DependsOn = null);
public record PublicationSchedule(DateTimeOffset At, string Actor);
public record PublicationDocument(byte[] Content, string Sha256);
public interface IPublicationDocumentRenderer
{
    byte[] Render(Bulletin bulletin);
}
public record BulletinPeriod(DateOnly Start, DateOnly End);
public record Bulletin(Guid Id, string Code, DateOnly End, int Revision, string Status, DateTimeOffset CreatedAt,
    DateTimeOffset? PublishedAt, BulletinPoint[] Points, Guid? Revises, string? RevisionReason, ReviewChecklist? Checklist,
    string Type = "SEMANAL", int? MunicipalityId = null, string? GeneratedBy = null, string? GenerationReason = null,
    BulletinPeriod? OwnPeriod = null, BulletinPeriod? PartnerPeriod = null, BulletinPeriod? IntensivePeriod = null, Guid? ReissuesDraft = null,
    string? ReviewNote = null, PublicationActivity[]? Activities = null, PublicationSchedule? Schedule = null,
    CalculationRun? Calculation = null);
public record CalculationRun(Guid Id, string EngineVersion, DateTimeOffset At, string Actor, Dictionary<string, string?> Origins);
public record Audit(Guid Id, DateTimeOffset At, string User, string Action, string Entity, string? Before, string? After,
    string? Function = null, string? IntegrationResult = null);
public record Restriction(string PointCode, DateOnly End, string Reason);
public record Flag(Guid BulletinId, string PointCode, string Expected, string? Installed, DateTimeOffset? UpdatedAt,
    string? MastStatus = null, string? Observation = null, DateTimeOffset? ExecutedAt = null, bool? Swapped = null, Guid? PlanId = null);
public record FlagStock(int Green, int Red, int Masts, DateTimeOffset At, string UpdatedBy);
public record FlagNote(string PointCode, string MastStatus, string Observation, DateTimeOffset At, string UpdatedBy);
public record OfficeState
{
    public List<Point> Points { get; init; } = [];
    public List<Beach> Beaches { get; init; } = [];
    public List<Laboratory> Laboratories { get; init; } = [];
    public List<PointGroup> Groups { get; init; } = [];
    public List<FlagOperator> FlagOperators { get; init; } = [];
    public List<ClassificationRule> Rules { get; init; } = [];
    public List<UnitConversion> Conversions { get; init; } = [];
    public List<Recipient> Recipients { get; init; } = [];
    public List<OperationalNotice> Notices { get; init; } = [];
    public List<LaboratoryResult> LaboratoryResults { get; init; } = [];
    public List<Batch> Batches { get; init; } = [];
    public List<Bulletin> Bulletins { get; init; } = [];
    public List<Restriction> Restrictions { get; init; } = [];
    public List<Flag> Flags { get; init; } = [];
    public List<FlagNote> FlagNotes { get; init; } = [];
    public List<FlagPlan> FlagPlans { get; init; } = [];
    public FlagStock? FlagInventory { get; set; }
    public List<Audit> Audits { get; init; } = [];
    public List<AnnualSnapshot> AnnualSnapshots { get; init; } = [];
    public Dictionary<Guid, PublicationDocument> PublicationDocuments { get; init; } = [];
}

public interface IOfficeStore
{
    Task<T> Read<T>(Func<OfficeState, T> read, CancellationToken token);
    Task<T> Write<T>(Func<OfficeState, T> write, CancellationToken token);
}

public sealed class WorkflowException(string message, int status = 400) : Exception(message)
{
    public int Status { get; } = status;
}
