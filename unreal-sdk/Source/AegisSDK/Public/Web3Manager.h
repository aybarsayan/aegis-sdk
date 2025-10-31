// Copyright (c) 2025 Aegis SDK Team. All Rights Reserved.

#pragma once

#include "CoreMinimal.h"
#include "UObject/NoExportTypes.h"
#include "AegisTypes.h"
#include "Interfaces/IHttpRequest.h"
#include "Web3Manager.generated.h"

/**
 * Web3 Manager for Unreal Engine
 * Handles blockchain connections and transactions using JSON-RPC
 */
UCLASS(BlueprintType)
class AEGISSDK_API UWeb3Manager : public UObject
{
	GENERATED_BODY()

public:
	UWeb3Manager();

	/** Initialize Web3 connection */
	UFUNCTION(BlueprintCallable, Category = "Aegis|Web3")
	void Initialize(
		EAegisNetworkType NetworkType,
		const FString& CustomRPCUrl,
		FOnAegisInitialized OnInitialized
	);

	/** Connect wallet using private key */
	UFUNCTION(BlueprintCallable, Category = "Aegis|Web3")
	void ConnectWallet(
		const FString& PrivateKey,
		FOnWalletConnected OnConnected
	);

	/** Get current wallet address */
	UFUNCTION(BlueprintCallable, BlueprintPure, Category = "Aegis|Web3")
	FString GetAddress() const { return WalletAddress; }

	/** Check if wallet is connected */
	UFUNCTION(BlueprintCallable, BlueprintPure, Category = "Aegis|Web3")
	bool IsConnected() const { return bIsConnected; }

	/** Get wallet balance */
	UFUNCTION(BlueprintCallable, Category = "Aegis|Web3")
	void GetBalance(
		const FString& Address,
		FOnBalanceRetrieved OnBalanceRetrieved
	);

	/** Get network information */
	UFUNCTION(BlueprintCallable, BlueprintPure, Category = "Aegis|Web3")
	FAegisNetworkInfo GetNetworkInfo() const;

	/** Send raw transaction */
	UFUNCTION(BlueprintCallable, Category = "Aegis|Web3")
	void SendTransaction(
		const FString& ToAddress,
		const FString& Data,
		float Value,
		TFunction<void(bool, FString)> OnComplete
	);

	/** Call contract function (read-only) */
	UFUNCTION(BlueprintCallable, Category = "Aegis|Web3")
	void CallContractFunction(
		const FString& ContractAddress,
		const FString& FunctionData,
		TFunction<void(bool, FString)> OnComplete
	);

	/** Send contract transaction (write) */
	UFUNCTION(BlueprintCallable, Category = "Aegis|Web3")
	void SendContractTransaction(
		const FString& ContractAddress,
		const FString& FunctionData,
		TFunction<void(bool, FString)> OnComplete
	);

	/** Get current block number */
	UFUNCTION(BlueprintCallable, Category = "Aegis|Web3")
	void GetBlockNumber(TFunction<void(bool, int64)> OnComplete);

	/** Get gas price */
	UFUNCTION(BlueprintCallable, Category = "Aegis|Web3")
	void GetGasPrice(TFunction<void(bool, int64)> OnComplete);

private:
	// Network configuration
	EAegisNetworkType CurrentNetworkType;
	FString RPCUrl;
	int32 ChainId;

	// Wallet data
	FString WalletAddress;
	FString PrivateKey;
	bool bIsConnected;

	// JSON-RPC request ID counter
	int32 RequestIdCounter;

	// RPC URLs for Moonbeam networks
	static const FString MoonbeamRPC;
	static const FString MoonriverRPC;
	static const FString MoonbaseRPC;

	// Helper functions
	FString GetRPCUrl(EAegisNetworkType NetworkType) const;
	int32 GetChainId(EAegisNetworkType NetworkType) const;
	void MakeJSONRPCRequest(
		const FString& Method,
		const TArray<TSharedPtr<FJsonValue>>& Params,
		TFunction<void(bool, TSharedPtr<FJsonObject>)> OnComplete
	);

	void OnHttpRequestComplete(
		FHttpRequestPtr Request,
		FHttpResponsePtr Response,
		bool bWasSuccessful,
		TFunction<void(bool, TSharedPtr<FJsonObject>)> Callback
	);

	// Address and signing utilities
	FString DeriveAddressFromPrivateKey(const FString& PrivateKey) const;
	FString SignTransaction(
		const FString& To,
		const FString& Data,
		int64 Value,
		int64 Nonce,
		int64 GasLimit,
		int64 GasPrice
	) const;
};
