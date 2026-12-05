# Windows History Machine — native edition

Target: Windows PC, Radeon RX 7900 XT, Unreal Engine 5.6, DX12/SM6.
The browser prototype remains independent.

## Local prerequisites
- Unreal Engine 5.6 installed through Epic Games Launcher.
- Visual Studio 2022 with Game development with C++ and Windows SDK.
- AMD FSR Unreal plugin 4.1.2 for UE 5.6: https://gpuopen.com/learn/ue-fsr/
- Current compatible Radeon driver.

Extract the official AMD plugin into native/Plugins (preserve the plugin's own folder structure).
Enable AMD FSR Upscaling in the editor and restart. Frame Generation must remain off.
The game mode checks the documented FSR console variables and selects Quality mode.
Without the plugin, Unreal TSR remains the fallback. No frame interpolation is requested.

Open HistoryMachine.uproject, allow the C++ module to compile.
Run the editor import script after obtaining an unbaked PBR export from Blender.
The generated level must be saved as /Game/Museum/DigitalDecade.
The browser's baked GLB is NOT the preferred source for Unreal because Lumen needs physical materials.

Status: initial source project, not compiled or visually validated in Unreal.
No Windows guest integration yet.
