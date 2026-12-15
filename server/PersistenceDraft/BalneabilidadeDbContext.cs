using Microsoft.EntityFrameworkCore;

namespace Balneabilidade.PersistenceDraft;

public sealed class BalneabilidadeDbContext(DbContextOptions<BalneabilidadeDbContext> options) : DbContext(options)
{
    internal DbSet<OfficeRow> Records => Set<OfficeRow>();
    internal DbSet<StoreRevision> Revisions => Set<StoreRevision>();

    protected override void OnModelCreating(ModelBuilder model)
    {
        model.HasDefaultSchema("bal");
        model.Entity<OfficeRow>(entity =>
        {
            entity.ToTable("TB_RegistroAplicBaln");
            entity.HasKey(r => new { r.Kind, r.Key });
            var kind = entity.Property(r => r.Kind).HasMaxLength(32).IsUnicode(false);
            var key = entity.Property(r => r.Key).HasMaxLength(220);
            if (Database.IsSqlServer()) { kind.UseCollation("Latin1_General_100_BIN2"); key.UseCollation("Latin1_General_100_BIN2"); }
            entity.HasIndex(r => new { r.Kind, r.Position });
        });
        model.Entity<StoreRevision>(entity =>
        {
            entity.ToTable("TB_ControleAplicBaln");
            entity.Property(r => r.Id).ValueGeneratedNever();
            entity.Property(r => r.ImportHash).HasMaxLength(64).IsUnicode(false);
            entity.HasData(new StoreRevision { Id = 1 });
        });

        Table<BeachSql>(model, "TB_DicnrPraia", nameof(BeachSql.NumPraia));
        model.Entity<BeachSql>().Property(r => r.ValExtPraia).HasPrecision(12, 3);
        Table<BeachTownSql>(model, "TB_PraiaMuncpBaln", nameof(BeachTownSql.NumPraia), nameof(BeachTownSql.NumMuncp));
        model.Entity<BeachTownSql>().HasOne<BeachSql>().WithMany().HasForeignKey(r => r.NumPraia).OnDelete(DeleteBehavior.Restrict);
        Table<GroupSql>(model, "TB_GrupoPontoBaln", nameof(GroupSql.NumGrupoPonto));
        Table<PointSql>(model, "TB_PontoBaln", nameof(PointSql.NumPontoMontr));
        model.Entity<PointSql>().Property(r => r.NumPontoMontr).ValueGeneratedNever();
        model.Entity<PointSql>().Property(r => r.ValDistExtNorte).HasPrecision(12, 3);
        model.Entity<PointSql>().HasOne<BeachTownSql>().WithMany()
            .HasForeignKey(r => new { r.NumPraia, r.NumMuncp }).OnDelete(DeleteBehavior.Restrict);
        Table<MembershipSql>(model, "TB_PontoGrupoBaln", nameof(MembershipSql.NumVinculo));
        model.Entity<MembershipSql>().HasOne<PointSql>().WithMany().HasForeignKey(r => r.NumPontoMontr).OnDelete(DeleteBehavior.Restrict);
        model.Entity<MembershipSql>().HasOne<GroupSql>().WithMany().HasForeignKey(r => r.NumGrupoPonto).OnDelete(DeleteBehavior.Restrict);
        Table<MembershipDaySql>(model, "TB_DiaColetaVinclBaln", nameof(MembershipDaySql.NumVinculo), nameof(MembershipDaySql.NumDiaSemana));
        model.Entity<MembershipDaySql>().HasOne<MembershipSql>().WithMany().HasForeignKey(r => r.NumVinculo).OnDelete(DeleteBehavior.Restrict);
        Table<LabSql>(model, "TB_LabConvBaln", nameof(LabSql.NumLabConv));
        Table<LabDaySql>(model, "TB_DiaColetaLabBaln", nameof(LabDaySql.NumLabConv), nameof(LabDaySql.NumDiaSemana));
        model.Entity<LabDaySql>().HasOne<LabSql>().WithMany().HasForeignKey(r => r.NumLabConv).OnDelete(DeleteBehavior.Restrict);
        Table<BatchSql>(model, "TB_LoteBaln", nameof(BatchSql.NumLote));
        model.Entity<BatchSql>().HasIndex(r => r.CodCorrelacao).IsUnique();
        Table<BulletinTypeSql>(model, "TB_TipoBoletimBaln", nameof(BulletinTypeSql.NumTipoBoletim));
        Table<BulletinSql>(model, "TB_BoletimBaln", nameof(BulletinSql.NumBoletim));
        model.Entity<BulletinSql>().HasOne<BulletinTypeSql>().WithMany().HasForeignKey(r => r.NumTipoBoletim).OnDelete(DeleteBehavior.Restrict);
        model.Entity<BulletinSql>().HasOne<BulletinSql>().WithMany().HasForeignKey(r => r.NumBoletimAnt).OnDelete(DeleteBehavior.Restrict);
        Table<BulletinPointSql>(model, "TB_BoletimPontoBaln", nameof(BulletinPointSql.NumBoletim), nameof(BulletinPointSql.NumPontoMontr));
        model.Entity<BulletinPointSql>().HasOne<BulletinSql>().WithMany().HasForeignKey(r => r.NumBoletim).OnDelete(DeleteBehavior.Restrict);
        model.Entity<BulletinPointSql>().HasOne<PointSql>().WithMany().HasForeignKey(r => r.NumPontoMontr).OnDelete(DeleteBehavior.Restrict);
        Table<AuditSql>(model, "TB_LogBaln", nameof(AuditSql.NumEvento));
    }

    private static void Table<T>(ModelBuilder model, string name, params string[] key) where T : class
        => model.Entity<T>().ToTable(name).HasKey(key);
}

internal sealed class BeachSql
{
    public int NumPraia { get; set; }
    public string DesPraia { get; set; } = "";
    public string SglPraia { get; set; } = "";
    public decimal ValExtPraia { get; set; }
    public string SitRegistro { get; set; } = "";
}
internal sealed class BeachTownSql
{
    public int NumPraia { get; set; }
    public int NumMuncp { get; set; }
}
internal sealed class GroupSql
{
    public int NumGrupoPonto { get; set; }
    public string DesGrupoPonto { get; set; } = "";
    public bool FlgAprsBoletim { get; set; }
    public bool FlgConsResltUm { get; set; }
    public bool FlgGeraDomingo { get; set; }
    public bool FlgGrupoExcl { get; set; }
    public string? DesMotvoCriac { get; set; }
    public DateOnly DatInicVignc { get; set; }
    public DateOnly? DatFimVignc { get; set; }
}
internal sealed class PointSql
{
    public int NumPontoMontr { get; set; }
    public byte NumPerddMontr { get; set; }
    public int NumMuncp { get; set; }
    public int NumPraia { get; set; }
    public byte? NumZonaUtm { get; set; }
    public string DesLocalRefrn { get; set; } = "";
    public decimal ValDistExtNorte { get; set; }
    public int NumSeqncPonto { get; set; }
    public DateOnly DatCadstPonto { get; set; }
}
internal sealed class MembershipSql
{
    public long NumVinculo { get; set; }
    public int NumPontoMontr { get; set; }
    public int NumGrupoPonto { get; set; }
    public DateOnly DatInicVignc { get; set; }
    public DateOnly? DatFimVignc { get; set; }
    public string? DesMotvoVincl { get; set; }
}
internal sealed class MembershipDaySql
{
    public long NumVinculo { get; set; }
    public byte NumDiaSemana { get; set; }
}
internal sealed class LabSql
{
    public int NumLabConv { get; set; }
    public string DesLabConv { get; set; } = "";
    public int NumMuncp { get; set; }
    public string DesEmail { get; set; } = "";
    public string? NumTelefone { get; set; }
    public string? DesConvenio { get; set; }
    public string SitRegistro { get; set; } = "";
}
internal sealed class LabDaySql
{
    public int NumLabConv { get; set; }
    public byte NumDiaSemana { get; set; }
}
internal sealed class BatchSql
{
    public long NumLote { get; set; }
    public DateTime DatSolicitacao { get; set; }
    public string CodOrigem { get; set; } = "";
    public string CodTipoExecucao { get; set; } = "";
    public Guid CodCorrelacao { get; set; }
    public string? DesContexto { get; set; }
}
internal sealed class BulletinTypeSql
{
    public byte NumTipoBoletim { get; set; }
    public string DesTipoBoletim { get; set; } = "";
    public string SitRegistro { get; set; } = "";
}
internal sealed class BulletinSql
{
    public long NumBoletim { get; set; }
    public byte NumTipoBoletim { get; set; }
    public DateTime DatGeracao { get; set; }
    public DateTime? DatPublicacao { get; set; }
    public string CodUsuario { get; set; } = "";
    public string SitBoletim { get; set; } = "";
    public string? CodNumeroPublico { get; set; }
    public string? DesMotvoGerac { get; set; }
    public string? DesJustfReemis { get; set; }
    public long? NumBoletimAnt { get; set; }
    public DateOnly? DatInicProprio { get; set; }
    public DateOnly? DatFimProprio { get; set; }
    public DateOnly? DatInicConv { get; set; }
    public DateOnly? DatFimConv { get; set; }
    public DateOnly? DatInicIntens { get; set; }
    public DateOnly? DatFimIntens { get; set; }
}
internal sealed class BulletinPointSql
{
    public long NumBoletim { get; set; }
    public int NumPontoMontr { get; set; }
    public long? NumBoletimOrigem { get; set; }
    public string? DesMotivoAusencia { get; set; }
}
internal sealed class AuditSql
{
    public long NumEvento { get; set; }
    public Guid CodCorrelacao { get; set; }
    public string? CodUsuario { get; set; }
    public string DesFuncao { get; set; } = "";
    public string CodAcao { get; set; } = "";
    public DateTime DatEvento { get; set; }
    public string? DesValorAnterior { get; set; }
    public string? DesValorPosterior { get; set; }
    public string? SitIntegracao { get; set; }
    public string? DesChaveObjeto { get; set; }
}
