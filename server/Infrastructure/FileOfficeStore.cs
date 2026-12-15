using System.Text.Json;
using Balneabilidade.Application;

namespace Balneabilidade.Infrastructure;

public sealed class FileOfficeStore : IOfficeStore, IDisposable
{
    private readonly SemaphoreSlim gate = new(1);
    private readonly string path;
    private readonly FileStream processLock;
    private static readonly JsonSerializerOptions Options = new(JsonSerializerDefaults.Web);

    public FileOfficeStore(string fileName)
    {
        path = Path.GetFullPath(fileName);
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        processLock = File.Open(path + ".lock", FileMode.OpenOrCreate, FileAccess.ReadWrite, FileShare.None);
    }

    public async Task<T> Read<T>(Func<OfficeState, T> read, CancellationToken token)
    {
        await gate.WaitAsync(token);
        try { return read(await Load(token)); }
        finally { gate.Release(); }
    }

    public async Task<T> Write<T>(Func<OfficeState, T> write, CancellationToken token)
    {
        await gate.WaitAsync(token);
        var temporary = path + ".tmp";
        try
        {
            var state = await Load(token);
            var result = write(state);
            await using (var stream = File.Create(temporary))
            {
                await JsonSerializer.SerializeAsync(stream, state, Options, token);
                await stream.FlushAsync(token);
                stream.Flush(flushToDisk: true);
            }
            File.Move(temporary, path, overwrite: true);
            return result;
        }
        finally
        {
            try { if (File.Exists(temporary)) File.Delete(temporary); }
            finally { gate.Release(); }
        }
    }

    private async Task<OfficeState> Load(CancellationToken token)
    {
        if (!File.Exists(path)) return new();
        await using var stream = File.OpenRead(path);
        return await JsonSerializer.DeserializeAsync<OfficeState>(stream, Options, token)
            ?? throw new InvalidDataException("Dados de operação inválidos.");
    }

    public void Dispose()
    {
        processLock.Dispose();
        gate.Dispose();
    }
}
