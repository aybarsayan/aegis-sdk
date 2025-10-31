// Copyright (c) 2025 Aegis SDK Team. All Rights Reserved.

#pragma once

#include "CoreMinimal.h"
#include "UObject/NoExportTypes.h"
#include "AegisTypes.h"
#include "Web3Manager.h"
#include "EconomyManager.generated.h"

/**
 * Economy Manager for Unreal Engine
 * Manages game tokens, rewards, and economic analytics
 */
UCLASS(BlueprintType)
class AEGISSDK_API UEconomyManager : public UObject
{
	GENERATED_BODY()

public:
	UEconomyManager();

	/** Initialize Economy Manager */
	UFUNCTION(BlueprintCallable, Category = "Aegis|Economy")
	void Initialize(
		UWeb3Manager* InWeb3Manager,
		const FString& ContractAddress
	);

	/** Get token balance of address */
	UFUNCTION(BlueprintCallable, Category = "Aegis|Economy")
	void GetBalance(
		const FString& Address,
		FOnBalanceRetrieved OnBalanceRetrieved
	);

	/** Get total tokens earned by player */
	UFUNCTION(BlueprintCallable, Category = "Aegis|Economy")
	void GetTotalEarned(
		const FString& Address,
		TFunction<void(bool, float)> OnComplete
	);

	/** Get total tokens spent by player */
	UFUNCTION(BlueprintCallable, Category = "Aegis|Economy")
	void GetTotalSpent(
		const FString& Address,
		TFunction<void(bool, float)> OnComplete
	);

	/** Get player's complete economic stats */
	UFUNCTION(BlueprintCallable, Category = "Aegis|Economy")
	void GetPlayerStats(
		const FString& Address,
		FOnPlayerStatsRetrieved OnStatsRetrieved
	);

	/** Get effective drop rate for an item */
	UFUNCTION(BlueprintCallable, Category = "Aegis|Economy")
	void GetDropRate(
		int32 ItemId,
		TFunction<void(bool, float)> OnComplete
	);

	/** Get effective crafting cost for an item */
	UFUNCTION(BlueprintCallable, Category = "Aegis|Economy")
	void GetCraftingCost(
		int32 ItemId,
		TFunction<void(bool, float)> OnComplete
	);

	/** Get economy health metrics */
	UFUNCTION(BlueprintCallable, Category = "Aegis|Economy")
	void GetEconomyHealth(FOnEconomyHealthRetrieved OnHealthRetrieved);

	/** Calculate item drop chance and roll */
	UFUNCTION(BlueprintCallable, Category = "Aegis|Economy")
	void RollItemDrop(
		int32 ItemId,
		TFunction<void(bool, bool)> OnComplete
	);

	/** Check if player can afford crafting */
	UFUNCTION(BlueprintCallable, Category = "Aegis|Economy")
	void CanAffordCrafting(
		const FString& Address,
		int32 ItemId,
		TFunction<void(bool, bool)> OnComplete
	);

	/** Get recommended item pricing */
	UFUNCTION(BlueprintCallable, Category = "Aegis|Economy")
	void GetRecommendedPrice(
		int32 ItemId,
		const FString& ItemType,
		TFunction<void(bool, float)> OnComplete
	);

private:
	UPROPERTY()
	TObjectPtr<UWeb3Manager> Web3Manager;

	FString ContractAddress;

	// Contract function selectors
	static const FString BalanceOfFunctionSelector;
	static const FString TotalEarnedFunctionSelector;
	static const FString TotalSpentFunctionSelector;
	static const FString GetEffectiveDropRateFunctionSelector;
	static const FString GetEffectiveCraftingCostFunctionSelector;
	static const FString GetEconomyHealthFunctionSelector;

	// Helper functions
	FString EncodeFunctionCall(const FString& Selector, const TArray<FString>& Params) const;
	float DecodeWeiToFloat(const FString& HexData) const;
	int64 DecodeUint256(const FString& HexData) const;
	FAegisEconomyHealth DecodeEconomyHealth(const FString& HexData) const;
};
