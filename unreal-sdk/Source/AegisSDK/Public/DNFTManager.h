// Copyright (c) 2025 Aegis SDK Team. All Rights Reserved.

#pragma once

#include "CoreMinimal.h"
#include "UObject/NoExportTypes.h"
#include "AegisTypes.h"
#include "Web3Manager.h"
#include "DNFTManager.generated.h"

/**
 * Dynamic NFT Manager for Unreal Engine
 * Manages minting, evolution, and metadata for dynamic NFTs
 */
UCLASS(BlueprintType)
class AEGISSDK_API UDNFTManager : public UObject
{
	GENERATED_BODY()

public:
	UDNFTManager();

	/** Initialize DNFT Manager */
	UFUNCTION(BlueprintCallable, Category = "Aegis|NFT")
	void Initialize(
		UWeb3Manager* InWeb3Manager,
		const FString& ContractAddress
	);

	/** Mint a new dynamic NFT */
	UFUNCTION(BlueprintCallable, Category = "Aegis|NFT")
	void MintNFT(
		const FString& ToAddress,
		const FAegisNFTMetadata& Metadata,
		FOnNFTMinted OnMinted
	);

	/** Add experience points to NFT */
	UFUNCTION(BlueprintCallable, Category = "Aegis|NFT")
	void AddExperience(
		int64 TokenId,
		int64 Amount,
		FOnExperienceAdded OnExperienceAdded
	);

	/** Get NFT evolution level */
	UFUNCTION(BlueprintCallable, Category = "Aegis|NFT")
	void GetEvolutionLevel(
		int64 TokenId,
		TFunction<void(bool, int32)> OnComplete
	);

	/** Get NFT experience points */
	UFUNCTION(BlueprintCallable, Category = "Aegis|NFT")
	void GetExperience(
		int64 TokenId,
		TFunction<void(bool, int64)> OnComplete
	);

	/** Get NFT metadata URI */
	UFUNCTION(BlueprintCallable, Category = "Aegis|NFT")
	void GetTokenURI(
		int64 TokenId,
		TFunction<void(bool, FString)> OnComplete
	);

	/** Get NFT balance of address */
	UFUNCTION(BlueprintCallable, Category = "Aegis|NFT")
	void GetBalance(
		const FString& Address,
		TFunction<void(bool, int32)> OnComplete
	);

	/** Get complete NFT data */
	UFUNCTION(BlueprintCallable, Category = "Aegis|NFT")
	void GetNFTData(
		int64 TokenId,
		TFunction<void(bool, FAegisNFTData)> OnComplete
	);

	/** Calculate XP required for next level */
	UFUNCTION(BlueprintCallable, BlueprintPure, Category = "Aegis|NFT")
	static int64 CalculateRequiredXP(int32 CurrentLevel);

	/** Upload metadata to IPFS */
	UFUNCTION(BlueprintCallable, Category = "Aegis|NFT")
	void UploadMetadata(
		const FAegisNFTMetadata& Metadata,
		TFunction<void(bool, FString)> OnComplete
	);

private:
	UPROPERTY()
	TObjectPtr<UWeb3Manager> Web3Manager;

	FString ContractAddress;

	// Contract function selectors
	static const FString MintFunctionSelector;
	static const FString AddExperienceFunctionSelector;
	static const FString GetEvolutionLevelFunctionSelector;
	static const FString GetExperienceFunctionSelector;
	static const FString TokenURIFunctionSelector;
	static const FString BalanceOfFunctionSelector;

	// Helper functions
	FString EncodeMetadataToJSON(const FAegisNFTMetadata& Metadata) const;
	FString EncodeFunctionCall(const FString& Selector, const TArray<FString>& Params) const;
	int64 DecodeUint256(const FString& HexData) const;
	FString DecodeString(const FString& HexData) const;
};
