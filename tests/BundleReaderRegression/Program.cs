using System.Collections;
using System.Reflection;
using System.Runtime.Loader;

if (args.Length != 2)
    throw new ArgumentException("사용법: dotnet run --project tests/BundleReaderRegression -- <모드 DLL 경로> <게임 경로>");
string modPath = Path.GetFullPath(args[0]);
string gamePath = Path.GetFullPath(args[1]);
AssemblyLoadContext.Default.Resolving += (context, name) =>
{
    foreach (string dir in new[] { gamePath, Path.Combine(gamePath, "smapi-internal") })
    {
        string path = Path.Combine(dir, name.Name + ".dll");
        if (File.Exists(path)) return context.LoadFromAssemblyPath(path);
    }
    return null;
};
var parser = Assembly.LoadFrom(modPath).GetType("StardewCompanion.BundleReader")!
    .GetMethod("TryParse", BindingFlags.Static | BindingFlags.NonPublic)!;

object? Read(string definition, bool[] states, bool expected = true)
{
    object?[] parameters = { "Pantry", 3, definition, states, null, "" };
    bool result = (bool)parser.Invoke(null, parameters)!;
    if (result != expected) throw new Exception($"판독 결과 오류: {parameters[5]}");
    return parameters[4];
}
string Definition(int count, int required) => "Test//" + string.Join(" ", Enumerable.Range(0, count).Select(i => $"{24 + i} 1 0")) + $"/0/{required}";
bool Complete(object bundle) => (bool)bundle.GetType().GetProperty("Complete")!.GetValue(bundle)!;
object?[] Submitted(object bundle) => ((IEnumerable)bundle.GetType().GetProperty("Slots")!.GetValue(bundle)!).Cast<object>()
    .Select(slot => slot.GetType().GetProperty("Submitted")!.GetValue(slot)).ToArray();
void Check(bool value, string message) { if (!value) throw new Exception(message); }

// Regression cases: normal 6 ingredients/18 states, older 11/18, remixed 2/12.
foreach (var (ingredients, length, required) in new[] { (6, 18, 5), (11, 18, 11), (2, 12, 1) })
{
    var result = Read(Definition(ingredients, required), new bool[length])!;
    Check(!Complete(result) && Submitted(result).Length == ingredients, $"{ingredients}/{length}: 초기 상태 오류");
    Check(Submitted(result).All(value => Equals(value, false)), $"{ingredients}/{length}: 제출 상태 오류");
}

// Extra true values must not count as deposited ingredients or completed bundles.
var extraStates = new bool[12];
Array.Fill(extraStates, true, 2, 10);
var extra = Read(Definition(2, 1), extraStates)!;
Check(!Complete(extra) && Submitted(extra).All(value => Equals(value, false)), "여분 배열이 진행률에 반영됨");

// The menu marks a choice bundle complete based on its actual ingredient entries,
// even while extra entries are false. The selected ingredient is no longer provable.
var choiceStates = new bool[12];
choiceStates[1] = true;
var choice = Read(Definition(2, 1), choiceStates)!;
Check(Complete(choice) && Submitted(choice).All(value => value is null), "선택형 꾸러미 완료 판정 오류");

var fullStates = new bool[18];
Array.Fill(fullStates, true, 0, 6);
var full = Read(Definition(6, 6), fullStates)!;
Check(Complete(full) && Submitted(full).All(value => Equals(value, true)), "전체 제출 꾸러미 완료 판정 오류");
Read(Definition(11, 11), new bool[10], false);
Console.WriteLine("일반·리믹스·오래된 월드 배열 길이와 제출·완료 판정 회귀 검사 통과");
