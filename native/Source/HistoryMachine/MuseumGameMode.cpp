#include "MuseumGameMode.h"
#include "MuseumVisitor.h"
#include "HAL/IConsoleManager.h"
AMuseumGameMode::AMuseumGameMode() { DefaultPawnClass=AMuseumVisitor::StaticClass(); }
void AMuseumGameMode::BeginPlay() {
 Super::BeginPlay();
 auto& C=IConsoleManager::Get();
 auto Set=[&C](const TCHAR* Name,int32 Value){if(auto* V=C.FindConsoleVariable(Name))V->Set(Value,ECVF_SetByCode);};
 Set(TEXT("r.FidelityFX.FI.Enabled"),0);
 Set(TEXT("r.FidelityFX.FSR.QualityMode"),1);
 Set(TEXT("r.FidelityFX.FSR.Enabled"),1);
 UE_LOG(LogTemp,Display,TEXT("Museum upscaling: %s; frame generation disabled"),C.FindConsoleVariable(TEXT("r.FidelityFX.FSR.Enabled"))?TEXT("FSR plugin detected"):TEXT("TSR fallback"));
}
