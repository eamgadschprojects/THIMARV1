package com.example.thimarv1.data

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.thimarv1.BuildConfig
import com.example.thimarv1.data.PlantThreshold
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.time.LocalTime
import java.time.format.DateTimeFormatter
import java.util.concurrent.TimeUnit

private const val GROQ_URL   = "https://api.groq.com/openai/v1/chat/completions"
private const val GROQ_MODEL = "llama-3.1-8b-instant"
private const val SYSTEM_PROMPT =
    "You are ThimarBot, the AI assistant inside Thimar — a hydroponic monitoring app. " +
    "You ONLY answer questions about the Thimar app, the user's hydroponic system, plants, " +
    "sensor readings (pH, TDS, temperature, water level), pumps, and growing conditions. " +
    "If the user asks about ANYTHING else — coding, news, general knowledge, math, other topics — " +
    "politely decline and remind them you only assist with their hydroponic system. " +
    "Live sensor readings are prepended as [Live readings: ...] — always use them when answering " +
    "questions about the system. For greetings respond warmly but briefly without listing sensor data. " +
    "Keep replies to 1–3 sentences. No bullet points, no headers. At most one emoji per reply."

class ChatViewModel : ViewModel() {

    private val http = OkHttpClient.Builder()
        .connectTimeout(15, TimeUnit.SECONDS)
        .readTimeout(30, TimeUnit.SECONDS)
        .build()

    // Full conversation history sent to Groq each time (system + alternating user/assistant)
    private val history = mutableListOf(
        mapOf("role" to "system", "content" to SYSTEM_PROMPT)
    )

    var messages by mutableStateOf(
        listOf(ChatMessage("bot", "Hi! I'm ThimarBot 🌱 Ask me anything about your hydroponic system.", now()))
    )
        private set

    var isTyping by mutableStateOf(false)
        private set

    fun send(text: String, readings: SensorReadings, plant: PlantThreshold? = null) {
        val trimmed = text.trim()
        if (trimmed.isEmpty()) return

        messages  = messages + ChatMessage("user", trimmed, now())
        isTyping  = true

        val prompt = buildPrompt(trimmed, readings, plant)
        history.add(mapOf("role" to "user", "content" to prompt))

        viewModelScope.launch {
            try {
                val reply = withContext(Dispatchers.IO) { callGroq() }
                history.add(mapOf("role" to "assistant", "content" to reply))
                messages = messages + ChatMessage("bot", reply, now())
            } catch (e: Exception) {
                history.removeLastOrNull() // remove the failed user message from history
                messages = messages + ChatMessage(
                    "bot",
                    "⚠️ Couldn't reach ThimarBot right now. Check your internet connection and try again.",
                    now(),
                )
            } finally {
                isTyping = false
            }
        }
    }

    private fun buildPrompt(message: String, r: SensorReadings, plant: PlantThreshold?): String {
        val hasData = r.ph != null || r.tds != null || r.temperature != null || r.waterPresent != null
        if (!hasData && plant == null) return message

        val ctx = buildString {
            appendLine("[System context for this message — use this data to answer accurately:]")

            if (plant != null) {
                appendLine("Plant: ${plant.name} ${plant.emoji}")
                appendLine("Target pH: ${plant.phMin}–${plant.phMax}")
                appendLine("Target TDS: ${plant.tdsMin}–${plant.tdsMax} ppm")
                appendLine("Target EC: ${plant.ec} mS/cm")
            }

            if (hasData) {
                appendLine("--- Live sensor readings ---")
                r.ph?.let {
                    val status = if (plant != null) {
                        if (it < plant.phMin) "LOW — OUT OF RANGE"
                        else if (it > plant.phMax) "HIGH — OUT OF RANGE"
                        else "IN RANGE"
                    } else ""
                    appendLine("pH: ${"%.2f".format(it)} $status")
                }
                r.tds?.let {
                    val status = if (plant != null) {
                        if (it < plant.tdsMin) "LOW — OUT OF RANGE"
                        else if (it > plant.tdsMax) "HIGH — OUT OF RANGE"
                        else "IN RANGE"
                    } else ""
                    appendLine("TDS: ${"%.0f".format(it)} ppm $status")
                }
                r.temperature?.let {
                    appendLine("Temperature: ${"%.1f".format(it)}°C")
                }
                r.waterPresent?.let {
                    appendLine("Water level: ${if (it) "OK" else "EMPTY"}")
                }
            }
            append("---")
        }
        return "$ctx\n$message"
    }

    private fun callGroq(): String {
        val body = JSONObject().apply {
            put("model", GROQ_MODEL)
            put("messages", JSONArray().apply {
                history.forEach { msg ->
                    put(JSONObject().apply {
                        put("role",    msg["role"])
                        put("content", msg["content"])
                    })
                }
            })
            put("temperature", 0.7)
            put("max_tokens",  120)
        }

        val request = Request.Builder()
            .url(GROQ_URL)
            .header("Authorization", "Bearer ${BuildConfig.GROQ_API_KEY}")
            .header("Content-Type",  "application/json")
            .post(body.toString().toRequestBody("application/json".toMediaType()))
            .build()

        val response = http.newCall(request).execute()
        val raw = response.body?.string() ?: throw Exception("Empty response")
        if (!response.isSuccessful) throw Exception("HTTP ${response.code}")
        return JSONObject(raw)
            .getJSONArray("choices")
            .getJSONObject(0)
            .getJSONObject("message")
            .getString("content")
            .trim()
    }

    private fun now(): String =
        LocalTime.now().format(DateTimeFormatter.ofPattern("h:mm a"))
}
