// Copyright (c) 2025 Aegis SDK Team. All Rights Reserved.

#pragma once

#include "CoreMinimal.h"
#include "Modules/ModuleManager.h"

/**
 * Aegis SDK Module
 * Main module class for the Aegis SDK plugin
 */
class FAegisSDKModule : public IModuleInterface
{
public:
	/** IModuleInterface implementation */
	virtual void StartupModule() override;
	virtual void ShutdownModule() override;

private:
	/** Handle to the test dll we will load */
	void* AegisLibraryHandle;
};
