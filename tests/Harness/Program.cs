// In-process xUnit runner for this VM: `dotnet test` / vstest cannot run here
// (the sandbox redirects .NET loopback TCP to the egress proxy, which refuses
// it). This harness instantiates each test class with one shared ApiFixture
// (WebApplicationFactory + TestServer, no real TCP) and invokes every
// [Fact] / [Theory] method sequentially, exactly like the xUnit collection
// runner would (tests are sequential: DisableTestParallelization).
// Run: ~/dotnet/dotnet run --project tests/Harness
using System.Reflection;
using Veloce.Tests;
using Xunit;
using Xunit.Sdk;

var testAssembly = typeof(ApiFixture).Assembly;
var fixture = new ApiFixture();
await fixture.InitializeAsync();

var passed = 0;
var failed = 0;
var failures = new List<string>();

var testClasses = testAssembly.GetTypes()
    .Where(t => t is { IsClass: true, IsAbstract: false } && t.Namespace == "Veloce.Tests")
    .Where(t => t.GetConstructors().Any(c =>
        c.GetParameters().Length == 1 && c.GetParameters()[0].ParameterType == typeof(ApiFixture)))
    .OrderBy(t => t.Name)
    .ToList();

foreach (var testClass in testClasses)
{
    var instance = Activator.CreateInstance(testClass, fixture)!;
    var methods = testClass.GetMethods(BindingFlags.Public | BindingFlags.Instance)
        .Where(m => m.GetCustomAttribute<FactAttribute>() is not null
            || m.GetCustomAttribute<TheoryAttribute>() is not null)
        .OrderBy(m => m.MetadataToken)
        .ToList();

    foreach (var method in methods)
    {
        // NOTE: TheoryAttribute derives from FactAttribute, so check Theory first.
        if (method.GetCustomAttribute<TheoryAttribute>() is not null)
        {
            var cases = method.GetCustomAttributes<DataAttribute>()
                .SelectMany(d => d.GetData(method));
            var index = 0;
            foreach (var caseArgs in cases)
                await RunOne($"{testClass.Name}.{method.Name}[{index++}]", () => Invoke(instance, method, caseArgs));
        }
        else
        {
            await RunOne($"{testClass.Name}.{method.Name}", () => Invoke(instance, method, null));
        }
    }
}

async Task RunOne(string name, Func<Task> run)
{
    try
    {
        await run();
        passed++;
        Console.WriteLine($"  PASS {name}");
    }
    catch (Exception ex)
    {
        failed++;
        var inner = ex is TargetInvocationException tie ? tie.InnerException ?? ex : ex;
        failures.Add(name);
        Console.WriteLine($"  FAIL {name}: {inner.GetType().Name}: {FirstLine(inner.Message)}");
    }
}

static async Task Invoke(object instance, MethodInfo method, object?[]? args)
{
    var result = method.Invoke(instance, args);
    if (result is Task task)
        await task;
}

static string FirstLine(string text) => text.Split('\n', StringSplitOptions.RemoveEmptyEntries).FirstOrDefault()?.Trim() ?? text;

try
{
    await fixture.DisposeAsync();
}
catch
{
    // Best effort cleanup of the throwaway test database.
}

Console.WriteLine();
Console.WriteLine($"TOTAL: {passed + failed}  PASSED: {passed}  FAILED: {failed}");
if (failures.Count > 0)
{
    Console.WriteLine("Failures:");
    foreach (var f in failures)
        Console.WriteLine($"  - {f}");
}
return failed == 0 ? 0 : 1;
