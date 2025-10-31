// Copyright (c) 2025 Aegis SDK Team. All Rights Reserved.

#pragma once

#include "CoreMinimal.h"
#include "AegisTypes.generated.h"

/**
 * Network types for Moonbeam ecosystem
 */
UENUM(BlueprintType)
enum class EAegisNetworkType : uint8
{
	Moonbeam = 0 UMETA(DisplayName = "Moonbeam Mainnet (1284)"),
	Moonriver = 1 UMETA(DisplayName = "Moonriver (1285)"),
	MoonbaseAlpha = 2 UMETA(DisplayName = "Moonbase Alpha Testnet (1287)"),
	Custom = 3 UMETA(DisplayName = "Custom Network")
};

/**
 * AI provider types
 */
UENUM(BlueprintType)
enum class EAegisAIProvider : uint8
{
	OpenAI = 0 UMETA(DisplayName = "OpenAI GPT-4"),
	Anthropic = 1 UMETA(DisplayName = "Anthropic Claude"),
	Gemini = 2 UMETA(DisplayName = "Google Gemini")
};

/**
 * Network information structure
 */
USTRUCT(BlueprintType)
struct FAegisNetworkInfo
{
	GENERATED_BODY()

	UPROPERTY(BlueprintReadOnly, Category = "Network")
	int32 ChainId = 0;

	UPROPERTY(BlueprintReadOnly, Category = "Network")
	FString NetworkName;

	UPROPERTY(BlueprintReadOnly, Category = "Network")
	FString RPCUrl;

	FAegisNetworkInfo()
		: ChainId(0)
	{
	}
};

/**
 * Configuration for Aegis SDK initialization
 */
USTRUCT(BlueprintType)
struct FAegisConfig
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Config")
	EAegisNetworkType NetworkType = EAegisNetworkType::MoonbaseAlpha;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Config")
	FString CustomRPCUrl;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Config")
	FString DNFTContractAddress;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Config")
	FString EconomyContractAddress;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Config")
	EAegisAIProvider DefaultAIProvider = EAegisAIProvider::OpenAI;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Config")
	FString OpenAIKey;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Config")
	FString AnthropicKey;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Config")
	FString GeminiKey;
};

/**
 * NFT Attributes
 */
USTRUCT(BlueprintType)
struct FAegisNFTAttributes
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "NFT")
	FString CharacterClass;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "NFT")
	int32 Strength = 0;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "NFT")
	int32 Intelligence = 0;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "NFT")
	int32 Dexterity = 0;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "NFT")
	FString Rarity;
};

/**
 * NFT Metadata
 */
USTRUCT(BlueprintType)
struct FAegisNFTMetadata
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "NFT")
	FString Name;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "NFT")
	FString Description;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "NFT")
	FString Image;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "NFT")
	FAegisNFTAttributes Attributes;
};

/**
 * NFT Data (complete information)
 */
USTRUCT(BlueprintType)
struct FAegisNFTData
{
	GENERATED_BODY()

	UPROPERTY(BlueprintReadOnly, Category = "NFT")
	int64 TokenId = 0;

	UPROPERTY(BlueprintReadOnly, Category = "NFT")
	int32 EvolutionLevel = 0;

	UPROPERTY(BlueprintReadOnly, Category = "NFT")
	int64 Experience = 0;

	UPROPERTY(BlueprintReadOnly, Category = "NFT")
	FString MetadataUri;

	UPROPERTY(BlueprintReadOnly, Category = "NFT")
	FString Owner;
};

/**
 * Mint Result
 */
USTRUCT(BlueprintType)
struct FAegisMintResult
{
	GENERATED_BODY()

	UPROPERTY(BlueprintReadOnly, Category = "NFT")
	bool bSuccess = false;

	UPROPERTY(BlueprintReadOnly, Category = "NFT")
	int64 TokenId = 0;

	UPROPERTY(BlueprintReadOnly, Category = "NFT")
	FString TransactionHash;

	UPROPERTY(BlueprintReadOnly, Category = "NFT")
	FString MetadataUri;

	UPROPERTY(BlueprintReadOnly, Category = "NFT")
	FString ErrorMessage;
};

/**
 * Player Economic Stats
 */
USTRUCT(BlueprintType)
struct FAegisPlayerEconomicStats
{
	GENERATED_BODY()

	UPROPERTY(BlueprintReadOnly, Category = "Economy")
	FString Address;

	UPROPERTY(BlueprintReadOnly, Category = "Economy")
	float Balance = 0.0f;

	UPROPERTY(BlueprintReadOnly, Category = "Economy")
	float TotalEarned = 0.0f;

	UPROPERTY(BlueprintReadOnly, Category = "Economy")
	float TotalSpent = 0.0f;

	UPROPERTY(BlueprintReadOnly, Category = "Economy")
	float NetWorth = 0.0f;

	UPROPERTY(BlueprintReadOnly, Category = "Economy")
	float SpendingRate = 0.0f;
};

/**
 * Economy Health
 */
USTRUCT(BlueprintType)
struct FAegisEconomyHealth
{
	GENERATED_BODY()

	UPROPERTY(BlueprintReadOnly, Category = "Economy")
	float CirculatingSupply = 0.0f;

	UPROPERTY(BlueprintReadOnly, Category = "Economy")
	float UtilizationRate = 0.0f;

	UPROPERTY(BlueprintReadOnly, Category = "Economy")
	float VelocityRate = 0.0f;
};

/**
 * Player Profile for AI
 */
USTRUCT(BlueprintType)
struct FAegisPlayerProfile
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "AI")
	int32 Level = 1;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "AI")
	FString Playstyle;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "AI")
	int32 CompletedQuests = 0;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "AI")
	TArray<FString> PreferredActivities;
};

/**
 * Quest Data
 */
USTRUCT(BlueprintType)
struct FAegisQuestData
{
	GENERATED_BODY()

	UPROPERTY(BlueprintReadOnly, Category = "AI")
	FString Title;

	UPROPERTY(BlueprintReadOnly, Category = "AI")
	FString Description;

	UPROPERTY(BlueprintReadOnly, Category = "AI")
	TArray<FString> Objectives;

	UPROPERTY(BlueprintReadOnly, Category = "AI")
	int32 Difficulty = 1;

	UPROPERTY(BlueprintReadOnly, Category = "AI")
	int32 EstimatedTime = 0;
};

// ========================================
// Delegate Declarations
// ========================================

/** Called when SDK initialization completes */
DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FOnAegisInitialized, bool, bSuccess);

/** Called when an error occurs */
DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FOnAegisError, const FString&, ErrorMessage);

/** Called when wallet connection completes */
DECLARE_DYNAMIC_DELEGATE_TwoParams(FOnWalletConnected, bool, bSuccess, const FString&, WalletAddress);

/** Called when AI response is generated */
DECLARE_DYNAMIC_DELEGATE_TwoParams(FOnAIResponseGenerated, bool, bSuccess, const FString&, Response);

/** Called when NFT is minted */
DECLARE_DYNAMIC_DELEGATE_OneParam(FOnNFTMinted, const FAegisMintResult&, Result);

/** Called when balance is retrieved */
DECLARE_DYNAMIC_DELEGATE_TwoParams(FOnBalanceRetrieved, bool, bSuccess, float, Balance);

/** Called when experience is added */
DECLARE_DYNAMIC_DELEGATE_TwoParams(FOnExperienceAdded, bool, bSuccess, int32, NewLevel);

/** Called when quest is generated */
DECLARE_DYNAMIC_DELEGATE_TwoParams(FOnQuestGenerated, bool, bSuccess, const FAegisQuestData&, QuestData);

/** Called when player stats are retrieved */
DECLARE_DYNAMIC_DELEGATE_TwoParams(FOnPlayerStatsRetrieved, bool, bSuccess, const FAegisPlayerEconomicStats&, Stats);

/** Called when economy health is retrieved */
DECLARE_DYNAMIC_DELEGATE_TwoParams(FOnEconomyHealthRetrieved, bool, bSuccess, const FAegisEconomyHealth&, Health);
