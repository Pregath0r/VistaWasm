#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "MuseumVisitor.generated.h"
class UCameraComponent;
UCLASS()
class HISTORYMACHINE_API AMuseumVisitor : public ACharacter {
 GENERATED_BODY()
 public:
 AMuseumVisitor();
 virtual void SetupPlayerInputComponent(UInputComponent* Input) override;
 protected:
 UPROPERTY(VisibleAnywhere) TObjectPtr<UCameraComponent> Eyes;
 void Forward(float Value);
 void Right(float Value);
 void Interact();
};
