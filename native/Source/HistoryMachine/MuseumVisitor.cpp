#include "MuseumVisitor.h"
#include "Camera/CameraComponent.h"
#include "Components/CapsuleComponent.h"
#include "Components/InputComponent.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "Engine/World.h"
#include "Engine/Engine.h"
AMuseumVisitor::AMuseumVisitor(){
 GetCapsuleComponent()->InitCapsuleSize(28.f,88.f);
 Eyes=CreateDefaultSubobject<UCameraComponent>(TEXT("Eyes"));
 Eyes->SetupAttachment(GetCapsuleComponent());Eyes->SetRelativeLocation(FVector(0,0,78));
 Eyes->bUsePawnControlRotation=true;Eyes->FieldOfView=85.f;
 bUseControllerRotationYaw=true;
 GetCharacterMovement()->MaxWalkSpeed=240.f;
 GetCharacterMovement()->bOrientRotationToMovement=false;
}
void AMuseumVisitor::Forward(float V){AddMovementInput(GetActorForwardVector(),V);}
void AMuseumVisitor::Right(float V){AddMovementInput(GetActorRightVector(),V);}
void AMuseumVisitor::SetupPlayerInputComponent(UInputComponent* Input){
 Super::SetupPlayerInputComponent(Input);
 Input->BindAxis("MoveForward",this,&AMuseumVisitor::Forward);
 Input->BindAxis("MoveRight",this,&AMuseumVisitor::Right);
 Input->BindAxis("Turn",this,&APawn::AddControllerYawInput);
 Input->BindAxis("LookUp",this,&APawn::AddControllerPitchInput);
 Input->BindAction("Interact",IE_Pressed,this,&AMuseumVisitor::Interact);
}
void AMuseumVisitor::Interact(){
 FHitResult Hit;const FVector Start=Eyes->GetComponentLocation();
 FCollisionQueryParams Params;Params.AddIgnoredActor(this);
 if(GetWorld()->LineTraceSingleByChannel(Hit,Start,Start+Eyes->GetForwardVector()*300.f,ECC_Visibility,Params)&&Hit.GetActor()){
  for(const FName Tag:Hit.GetActor()->Tags){
   if(Tag==TEXT("xp")||Tag==TEXT("vista")||Tag==TEXT("7")){
    if(GEngine)GEngine->AddOnScreenDebugMessage(-1,4.f,FColor::White,FString::Printf(TEXT("Windows %s - emulator not connected"),*Tag.ToString()));
    return;
   }
  }
 }
}
