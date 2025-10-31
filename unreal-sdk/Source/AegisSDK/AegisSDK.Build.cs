// Copyright (c) 2025 Aegis SDK Team. All Rights Reserved.

using UnrealBuildTool;

public class AegisSDK : ModuleRules
{
	public AegisSDK(ReadOnlyTargetRules Target) : base(Target)
	{
		PCHUsage = ModuleRules.PCHUsageMode.UseExplicitOrSharedPCHs;

		PublicIncludePaths.AddRange(
			new string[] {
				// Public include paths
			}
		);

		PrivateIncludePaths.AddRange(
			new string[] {
				// Private include paths
			}
		);

		PublicDependencyModuleNames.AddRange(
			new string[]
			{
				"Core",
				"CoreUObject",
				"Engine",
				"HTTP",
				"Json",
				"JsonUtilities",
			}
		);

		PrivateDependencyModuleNames.AddRange(
			new string[]
			{
				"Slate",
				"SlateCore",
			}
		);

		DynamicallyLoadedModuleNames.AddRange(
			new string[]
			{
				// Dynamically loaded modules
			}
		);

		// Enable C++17
		CppStandard = CppStandardVersion.Cpp17;

		// Enable RTTI for JSON parsing
		bEnableExceptions = true;
		bUseRTTI = true;
	}
}
