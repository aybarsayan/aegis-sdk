// Copyright (c) 2025 Aegis SDK Team. All Rights Reserved.

#pragma once

#include "CoreMinimal.h"
#include "UObject/NoExportTypes.h"
#include "AegisTypes.h"
#include "Interfaces/IHttpRequest.h"
#include "AIManager.generated.h"

/**
 * AI Manager for Unreal Engine
 * Integrates OpenAI, Anthropic Claude, and Google Gemini for game AI
 */
UCLASS(BlueprintType)
class AEGISSDK_API UAIManager : public UObject
{
	GENERATED_BODY()

public:
	UAIManager();

	/** Initialize AI Manager */
	UFUNCTION(BlueprintCallable, Category = "Aegis|AI")
	void Initialize(
		EAegisAIProvider DefaultProvider,
		bool bUseChainlink = false
	);

	/** Generate AI response with default provider */
	UFUNCTION(BlueprintCallable, Category = "Aegis|AI")
	void Generate(
		const FString& Prompt,
		FOnAIResponseGenerated OnGenerated,
		const FString& SystemPrompt = TEXT("You are a helpful game AI assistant.")
	);

	/** Generate AI response with specific provider */
	UFUNCTION(BlueprintCallable, Category = "Aegis|AI")
	void GenerateWithProvider(
		const FString& Prompt,
		EAegisAIProvider Provider,
		FOnAIResponseGenerated OnGenerated,
		const FString& SystemPrompt = TEXT("You are a helpful game AI assistant.")
	);

	/** Generate quest based on player profile */
	UFUNCTION(BlueprintCallable, Category = "Aegis|AI")
	void GenerateQuest(
		const FAegisPlayerProfile& PlayerProfile,
		FOnQuestGenerated OnQuestGenerated
	);

	/** Generate NPC dialogue */
	UFUNCTION(BlueprintCallable, Category = "Aegis|AI")
	void GenerateDialogue(
		const FString& NPCName,
		const FString& Personality,
		int32 RelationshipLevel,
		const FString& Situation,
		FOnAIResponseGenerated OnGenerated
	);

	/** Generate item description */
	UFUNCTION(BlueprintCallable, Category = "Aegis|AI")
	void GenerateItemDescription(
		const FString& ItemName,
		const FString& ItemType,
		const FString& Rarity,
		FOnAIResponseGenerated OnGenerated
	);

	/** Set default AI provider */
	UFUNCTION(BlueprintCallable, Category = "Aegis|AI")
	void SetDefaultProvider(EAegisAIProvider Provider);

	/** Get API key from environment or config */
	UFUNCTION(BlueprintCallable, Category = "Aegis|AI")
	static FString GetAPIKey(EAegisAIProvider Provider);

private:
	EAegisAIProvider DefaultProvider;
	bool bUseChainlinkForAI;

	// API endpoints
	static const FString OpenAIEndpoint;
	static const FString AnthropicEndpoint;
	static const FString GeminiEndpoint;

	// Helper functions
	void MakeOpenAIRequest(
		const FString& Prompt,
		const FString& SystemPrompt,
		FOnAIResponseGenerated OnGenerated
	);

	void MakeAnthropicRequest(
		const FString& Prompt,
		const FString& SystemPrompt,
		FOnAIResponseGenerated OnGenerated
	);

	void MakeGeminiRequest(
		const FString& Prompt,
		FOnAIResponseGenerated OnGenerated
	);

	void OnHttpRequestComplete(
		FHttpRequestPtr Request,
		FHttpResponsePtr Response,
		bool bWasSuccessful,
		EAegisAIProvider Provider,
		FOnAIResponseGenerated Callback
	);

	FString BuildQuestPrompt(const FAegisPlayerProfile& Profile) const;
	FAegisQuestData ParseQuestFromJSON(const FString& JSONResponse) const;
};
