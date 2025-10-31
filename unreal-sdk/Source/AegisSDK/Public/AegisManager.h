// Copyright (c) 2025 Aegis SDK Team. All Rights Reserved.

#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "AegisTypes.h"
#include "Web3Manager.h"
#include "AIManager.h"
#include "DNFTManager.h"
#include "EconomyManager.h"
#include "AegisManager.generated.h"

/**
 * Main Aegis SDK Manager
 * Central component for managing Web3, AI, NFT, and Economy systems
 * Place this actor in your level to use Aegis SDK
 */
UCLASS(BlueprintType, Blueprintable)
class AEGISSDK_API AAegisManager : public AActor
{
	GENERATED_BODY()

public:
	AAegisManager();

protected:
	virtual void BeginPlay() override;

public:
	/** Network Configuration */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Aegis|Network")
	EAegisNetworkType NetworkType = EAegisNetworkType::MoonbaseAlpha;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Aegis|Network")
	FString CustomRPCUrl;

	/** Contract Addresses */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Aegis|Contracts")
	FString DNFTContractAddress;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Aegis|Contracts")
	FString EconomyContractAddress;

	/** AI Configuration */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Aegis|AI")
	EAegisAIProvider DefaultAIProvider = EAegisAIProvider::OpenAI;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Aegis|AI")
	bool bUseChainlinkForAI = false;

	/** Module Instances */
	UPROPERTY(BlueprintReadOnly, Category = "Aegis|Modules")
	TObjectPtr<UWeb3Manager> Web3Manager;

	UPROPERTY(BlueprintReadOnly, Category = "Aegis|Modules")
	TObjectPtr<UAIManager> AIManager;

	UPROPERTY(BlueprintReadOnly, Category = "Aegis|Modules")
	TObjectPtr<UDNFTManager> DNFTManager;

	UPROPERTY(BlueprintReadOnly, Category = "Aegis|Modules")
	TObjectPtr<UEconomyManager> EconomyManager;

	/** Initialization */
	UFUNCTION(BlueprintCallable, Category = "Aegis")
	void Initialize(const FAegisConfig& Config);

	UFUNCTION(BlueprintCallable, Category = "Aegis")
	void InitializeWithDefaults();

	/** Wallet Connection */
	UFUNCTION(BlueprintCallable, Category = "Aegis|Wallet")
	void ConnectWallet(const FString& PrivateKey, FOnWalletConnected OnConnected);

	UFUNCTION(BlueprintCallable, Category = "Aegis|Wallet")
	FString GetWalletAddress() const;

	UFUNCTION(BlueprintCallable, Category = "Aegis|Wallet")
	bool IsWalletConnected() const;

	/** Quick Access Functions */

	/** Generate AI response with default provider */
	UFUNCTION(BlueprintCallable, Category = "Aegis|AI")
	void GenerateAIResponse(
		const FString& Prompt,
		FOnAIResponseGenerated OnGenerated
	);

	/** Mint a new dynamic NFT */
	UFUNCTION(BlueprintCallable, Category = "Aegis|NFT")
	void MintNFT(
		const FString& ToAddress,
		const FAegisNFTMetadata& Metadata,
		FOnNFTMinted OnMinted
	);

	/** Get player token balance */
	UFUNCTION(BlueprintCallable, Category = "Aegis|Economy")
	void GetTokenBalance(
		const FString& Address,
		FOnBalanceRetrieved OnBalanceRetrieved
	);

	/** Get network information */
	UFUNCTION(BlueprintCallable, BlueprintPure, Category = "Aegis|Network")
	FAegisNetworkInfo GetNetworkInfo() const;

	/** Check if connected to Moonbeam network */
	UFUNCTION(BlueprintCallable, BlueprintPure, Category = "Aegis|Network")
	bool IsMoonbeamNetwork() const;

	/** Events */
	UPROPERTY(BlueprintAssignable, Category = "Aegis|Events")
	FOnAegisInitialized OnInitialized;

	UPROPERTY(BlueprintAssignable, Category = "Aegis|Events")
	FOnAegisError OnError;

private:
	bool bIsInitialized;
	FString ConnectedWalletAddress;

	void OnInitializationComplete(bool bSuccess, const FString& ErrorMessage);
};
