package com.example.thimarv1.ui.screens

import androidx.compose.animation.*
import androidx.compose.animation.core.*
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.example.thimarv1.data.AppData
import com.example.thimarv1.data.ChatMessage
import com.example.thimarv1.data.ChatViewModel
import com.example.thimarv1.data.SensorViewModel
import com.example.thimarv1.ui.theme.*

@Composable
fun ChatScreen(
    selectedPlant: String     = "",
    chatVm: ChatViewModel     = viewModel(),
    sensorVm: SensorViewModel = viewModel(),
) {
    val readings  by sensorVm.readings.collectAsState()
    val plant     = AppData.thresholds.find { it.name == selectedPlant }
    val messages  = chatVm.messages
    val isTyping  = chatVm.isTyping
    var input     by remember { mutableStateOf("") }
    val listState = rememberLazyListState()

    // Scroll to bottom on new message or typing indicator
    LaunchedEffect(messages.size, isTyping) {
        listState.animateScrollToItem(messages.size + if (isTyping) 1 else 0)
    }

    fun send() {
        val text = input.trim()
        if (text.isEmpty()) return
        input = ""
        chatVm.send(text, readings, plant)
    }

    Column(modifier = Modifier.fillMaxSize()) {
        // Header
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(BgColor)
                .border(1.dp, BorderColor, RoundedCornerShape(0.dp))
                .padding(horizontal = 20.dp, vertical = 12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(11.dp),
        ) {
            Box {
                BotAvatar()
                Box(
                    modifier = Modifier
                        .align(Alignment.BottomEnd)
                        .size(9.dp)
                        .background(GreenColor, CircleShape)
                        .border(2.dp, BgColor, CircleShape)
                )
            }
            Column {
                Text("ThimarBot", color = TextColor, fontSize = 15.sp, fontWeight = FontWeight.Bold)
                Text(
                    if (isTyping) "● Typing…" else "● Online",
                    color = if (isTyping) AmberColor else GreenColor,
                    fontSize = 11.sp,
                    fontWeight = FontWeight.SemiBold,
                )
            }
        }

        // Messages
        LazyColumn(
            state = listState,
            modifier = Modifier
                .weight(1f)
                .padding(horizontal = 20.dp, vertical = 16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            items(messages) { msg -> ChatBubble(msg) }
            if (isTyping) item { TypingBubble() }
        }

        // Input bar
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(SurfaceColor)
                .border(1.dp, BorderColor, RoundedCornerShape(0.dp))
                .navigationBarsPadding()
                .padding(horizontal = 16.dp, vertical = 12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            TextField(
                value         = input,
                onValueChange = { input = it },
                modifier      = Modifier
                    .weight(1f)
                    .height(44.dp)
                    .clip(RoundedCornerShape(22.dp)),
                placeholder = {
                    Text("Ask about your system…", color = Text3Color, fontSize = 13.sp)
                },
                singleLine      = true,
                keyboardOptions = KeyboardOptions(imeAction = ImeAction.Send),
                keyboardActions = KeyboardActions(onSend = { send() }),
                colors          = TextFieldDefaults.colors(
                    focusedTextColor        = TextColor,
                    unfocusedTextColor      = TextColor,
                    focusedContainerColor   = BgColor,
                    unfocusedContainerColor = BgColor,
                    focusedIndicatorColor   = Color.Transparent,
                    unfocusedIndicatorColor = Color.Transparent,
                    cursorColor             = GreenColor,
                ),
                textStyle = LocalTextStyle.current.copy(fontSize = 13.sp),
            )
            Box(
                modifier = Modifier
                    .size(44.dp)
                    .background(
                        if (input.isNotBlank()) GreenColor else BorderColor,
                        CircleShape,
                    )
                    .clip(CircleShape),
                contentAlignment = Alignment.Center,
            ) {
                IconButton(onClick = { send() }, enabled = input.isNotBlank()) {
                    Icon(
                        Icons.AutoMirrored.Filled.Send,
                        contentDescription = "Send",
                        tint     = if (input.isNotBlank()) DarkLeafGreen else Text3Color,
                        modifier = Modifier.size(20.dp),
                    )
                }
            }
        }
    }
}

@Composable
private fun BotAvatar(modifier: Modifier = Modifier) {
    Box(
        modifier = modifier
            .size(30.dp)
            .background(Green12, CircleShape)
            .border(1.dp, GreenColor.copy(alpha = 0.4f), CircleShape),
        contentAlignment = Alignment.Center,
    ) {
        Icon(Icons.Filled.Eco, contentDescription = null, tint = GreenColor,
            modifier = Modifier.size(17.dp))
    }
}

@Composable
private fun ChatBubble(msg: ChatMessage) {
    val isBot = msg.from == "bot"
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = if (isBot) Arrangement.Start else Arrangement.End,
        verticalAlignment = Alignment.Bottom,
    ) {
        if (isBot) {
            BotAvatar()
            Spacer(Modifier.width(8.dp))
        }
        Column(horizontalAlignment = if (isBot) Alignment.Start else Alignment.End) {
            Box(
                modifier = Modifier
                    .widthIn(max = 280.dp)
                    .background(
                        if (isBot) SurfaceColor else GreenColor,
                        RoundedCornerShape(
                            topStart    = 16.dp, topEnd    = 16.dp,
                            bottomStart = if (isBot) 4.dp else 16.dp,
                            bottomEnd   = if (isBot) 16.dp else 4.dp,
                        )
                    )
                    .then(
                        if (isBot) Modifier.border(
                            1.dp, BorderColor,
                            RoundedCornerShape(topStart = 16.dp, topEnd = 16.dp,
                                bottomStart = 4.dp, bottomEnd = 16.dp)
                        ) else Modifier
                    )
                    .padding(horizontal = 13.dp, vertical = 10.dp),
            ) {
                Text(
                    msg.text,
                    color      = if (isBot) TextColor else DarkLeafGreen,
                    fontSize   = 13.sp,
                    lineHeight = 18.sp,
                    fontWeight = if (isBot) FontWeight.Normal else FontWeight.Medium,
                )
            }
            Spacer(Modifier.height(4.dp))
            Text(msg.time, color = Text3Color, fontSize = 10.sp)
        }
    }
}

@Composable
private fun TypingBubble() {
    val bounce by rememberInfiniteTransition(label = "bounce").animateFloat(
        initialValue = 0f, targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(1200), RepeatMode.Restart),
        label = "b",
    )
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.Start,
        verticalAlignment = Alignment.Bottom,
    ) {
        BotAvatar()
        Spacer(Modifier.width(8.dp))
        Box(
            modifier = Modifier
                .background(SurfaceColor, RoundedCornerShape(topStart = 16.dp, topEnd = 16.dp,
                    bottomStart = 4.dp, bottomEnd = 16.dp))
                .border(1.dp, BorderColor, RoundedCornerShape(topStart = 16.dp, topEnd = 16.dp,
                    bottomStart = 4.dp, bottomEnd = 16.dp))
                .padding(horizontal = 15.dp, vertical = 13.dp),
        ) {
            Row(horizontalArrangement = Arrangement.spacedBy(5.dp)) {
                repeat(3) { i ->
                    val phase   = (bounce + i * 0.16f) % 1f
                    val offsetY = if (phase in 0.3f..0.6f)
                        -5.dp * kotlin.math.abs(((phase - 0.3f) / 0.3f * 2 - 1).toFloat())
                    else 0.dp
                    Box(
                        modifier = Modifier
                            .size(7.dp)
                            .offset(y = offsetY)
                            .background(Text2Color, CircleShape)
                    )
                }
            }
        }
    }
}
