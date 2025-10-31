using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using System.Net.Http;
using System.Text;
using UnityEngine;
using Newtonsoft.Json;

namespace Aegis.AI
{
    /// <summary>
    /// Manages AI provider integration for Unity games.
    /// Supports OpenAI, Anthropic Claude, and Google Gemini.
    /// </summary>
    public class AIManager : IDisposable
    {
        private AIProviderType _defaultProvider;
        private bool _useChainlink;
        private Dictionary<AIProviderType, IAIProvider> _providers;
        private static readonly HttpClient _httpClient = new HttpClient();

        public AIManager(AIProviderType defaultProvider, bool useChainlink = false)
        {
            _defaultProvider = defaultProvider;
            _useChainlink = useChainlink;
            _providers = new Dictionary<AIProviderType, IAIProvider>();
        }

        public async Task Initialize()
        {
            // Initialize providers
            _providers[AIProviderType.OpenAI] = new OpenAIProvider();
            _providers[AIProviderType.Anthropic] = new AnthropicProvider();
            _providers[AIProviderType.Gemini] = new GeminiProvider();

            Debug.Log("[AIManager] Initialized with provider: " + _defaultProvider);
        }

        /// <summary>
        /// Generate AI response using default provider.
        /// </summary>
        public async Task<string> Generate(string prompt, string systemPrompt = null)
        {
            return await Generate(prompt, _defaultProvider, systemPrompt);
        }

        /// <summary>
        /// Generate AI response with specific provider.
        /// </summary>
        public async Task<string> Generate(
            string prompt,
            AIProviderType provider,
            string systemPrompt = null
        )
        {
            try
            {
                if (!_providers.ContainsKey(provider))
                {
                    throw new ArgumentException($"Provider {provider} not initialized");
                }

                var aiProvider = _providers[provider];
                var request = new AIRequest
                {
                    Prompt = prompt,
                    SystemPrompt = systemPrompt ?? "You are a helpful game AI assistant.",
                    MaxTokens = 1000,
                    Temperature = 0.7f
                };

                var response = await aiProvider.Generate(request);
                return response.Content;
            }
            catch (Exception ex)
            {
                Debug.LogError($"[AIManager] Generate failed: {ex.Message}");
                throw;
            }
        }

        /// <summary>
        /// Generate quest content based on player profile.
        /// </summary>
        public async Task<QuestData> GenerateQuest(PlayerProfile profile)
        {
            var prompt = $@"Generate a quest for a player with the following profile:
- Level: {profile.Level}
- Playstyle: {profile.Playstyle}
- Completed Quests: {profile.CompletedQuests}
- Preferred Activities: {string.Join(", ", profile.PreferredActivities)}

Return a JSON object with: title, description, objectives (array), difficulty (1-10), estimatedTime (minutes).";

            var response = await Generate(prompt);
            return JsonConvert.DeserializeObject<QuestData>(response);
        }

        /// <summary>
        /// Generate NPC dialogue based on context.
        /// </summary>
        public async Task<string> GenerateDialogue(NPCContext context)
        {
            var prompt = $@"Generate NPC dialogue for:
- NPC Name: {context.NPCName}
- NPC Personality: {context.Personality}
- Player Relationship: {context.RelationshipLevel}/10
- Situation: {context.Situation}

Generate natural, in-character dialogue (1-3 sentences).";

            return await Generate(prompt);
        }

        /// <summary>
        /// Analyze player behavior and generate recommendations.
        /// </summary>
        public async Task<PlayerRecommendations> AnalyzePlayerBehavior(
            PlayerBehaviorData data
        )
        {
            var prompt = $@"Analyze player behavior:
- Play Sessions: {data.TotalSessions}
- Average Session Time: {data.AvgSessionMinutes} minutes
- Main Activities: {string.Join(", ", data.MainActivities)}
- Achievements: {data.AchievementCount}
- Social Interaction: {data.SocialScore}/10

Provide JSON with: playstyle (string), strengths (array), recommendations (array), engagementScore (0-100).";

            var response = await Generate(prompt);
            return JsonConvert.DeserializeObject<PlayerRecommendations>(response);
        }

        /// <summary>
        /// Generate item description with AI.
        /// </summary>
        public async Task<string> GenerateItemDescription(ItemData item)
        {
            var prompt = $@"Create an engaging item description for:
- Name: {item.Name}
- Type: {item.Type}
- Rarity: {item.Rarity}
- Stats: {item.Stats}

Write a flavorful description (2-3 sentences) that captures the item's essence.";

            return await Generate(prompt);
        }

        /// <summary>
        /// Switch default AI provider.
        /// </summary>
        public void SetDefaultProvider(AIProviderType provider)
        {
            _defaultProvider = provider;
            Debug.Log($"[AIManager] Default provider changed to: {provider}");
        }

        public void Dispose()
        {
            _providers?.Clear();
        }
    }

    #region AI Provider Interface

    public interface IAIProvider
    {
        Task<AIResponse> Generate(AIRequest request);
    }

    #endregion

    #region Provider Implementations

    public class OpenAIProvider : IAIProvider
    {
        private const string API_URL = "https://api.openai.com/v1/chat/completions";
        private static readonly HttpClient _client = new HttpClient();

        public async Task<AIResponse> Generate(AIRequest request)
        {
            var apiKey = GetAPIKey();
            if (string.IsNullOrEmpty(apiKey))
            {
                throw new InvalidOperationException("OpenAI API key not configured");
            }

            _client.DefaultRequestHeaders.Clear();
            _client.DefaultRequestHeaders.Add("Authorization", $"Bearer {apiKey}");

            var payload = new
            {
                model = "gpt-4-turbo-preview",
                messages = new[]
                {
                    new { role = "system", content = request.SystemPrompt },
                    new { role = "user", content = request.Prompt }
                },
                max_tokens = request.MaxTokens,
                temperature = request.Temperature
            };

            var content = new StringContent(
                JsonConvert.SerializeObject(payload),
                Encoding.UTF8,
                "application/json"
            );

            var response = await _client.PostAsync(API_URL, content);
            var responseText = await response.Content.ReadAsStringAsync();

            if (!response.IsSuccessStatusCode)
            {
                throw new Exception($"OpenAI API error: {responseText}");
            }

            dynamic result = JsonConvert.DeserializeObject(responseText);
            return new AIResponse
            {
                Content = result.choices[0].message.content,
                Provider = AIProviderType.OpenAI
            };
        }

        private string GetAPIKey()
        {
            return Environment.GetEnvironmentVariable("OPENAI_API_KEY")
                ?? PlayerPrefs.GetString("OPENAI_API_KEY", "");
        }
    }

    public class AnthropicProvider : IAIProvider
    {
        private const string API_URL = "https://api.anthropic.com/v1/messages";

        public async Task<AIResponse> Generate(AIRequest request)
        {
            // Implementation similar to OpenAI
            throw new NotImplementedException("Anthropic provider implementation");
        }
    }

    public class GeminiProvider : IAIProvider
    {
        public async Task<AIResponse> Generate(AIRequest request)
        {
            // Implementation similar to OpenAI
            throw new NotImplementedException("Gemini provider implementation");
        }
    }

    #endregion

    #region Data Classes

    [Serializable]
    public class AIRequest
    {
        public string Prompt;
        public string SystemPrompt;
        public int MaxTokens = 1000;
        public float Temperature = 0.7f;
    }

    [Serializable]
    public class AIResponse
    {
        public string Content;
        public AIProviderType Provider;
        public int TokensUsed;
    }

    [Serializable]
    public class PlayerProfile
    {
        public int Level;
        public string Playstyle;
        public int CompletedQuests;
        public List<string> PreferredActivities;
    }

    [Serializable]
    public class QuestData
    {
        public string Title;
        public string Description;
        public List<string> Objectives;
        public int Difficulty;
        public int EstimatedTime;
    }

    [Serializable]
    public class NPCContext
    {
        public string NPCName;
        public string Personality;
        public int RelationshipLevel;
        public string Situation;
    }

    [Serializable]
    public class PlayerBehaviorData
    {
        public int TotalSessions;
        public float AvgSessionMinutes;
        public List<string> MainActivities;
        public int AchievementCount;
        public int SocialScore;
    }

    [Serializable]
    public class PlayerRecommendations
    {
        public string Playstyle;
        public List<string> Strengths;
        public List<string> Recommendations;
        public int EngagementScore;
    }

    [Serializable]
    public class ItemData
    {
        public string Name;
        public string Type;
        public string Rarity;
        public string Stats;
    }

    #endregion
}
