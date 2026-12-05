using UnrealBuildTool;
public class HistoryMachine : ModuleRules {
 public HistoryMachine(ReadOnlyTargetRules Target) : base(Target) {
  PCHUsage=PCHUsageMode.UseExplicitOrSharedPCHs;
  PublicDependencyModuleNames.AddRange(new string[] {"Core","CoreUObject","Engine","InputCore","Projects"});
 }
}
