using UnrealBuildTool;
public class HistoryMachineEditorTarget : TargetRules {
 public HistoryMachineEditorTarget(TargetInfo Target) : base(Target) {
  Type=TargetType.Editor; DefaultBuildSettings=BuildSettingsVersion.V5;
  IncludeOrderVersion=EngineIncludeOrderVersion.Unreal5_6;
  ExtraModuleNames.Add("HistoryMachine");
 }
}
