package com.example.thimarv1.ui.screens

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.*
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Check
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.thimarv1.data.AppData
import com.example.thimarv1.data.PlantThreshold
import com.example.thimarv1.ui.components.AppButton
import com.example.thimarv1.ui.theme.*
import kotlinx.coroutines.delay

@Composable
fun PlantSelectionScreen(onPlantSelected: (String) -> Unit) {
    var selected by remember { mutableStateOf<String?>(null) }
    var showSaved by remember { mutableStateOf(false) }
    var savedPlant by remember { mutableStateOf<String?>(null) }

    LaunchedEffect(showSaved) {
        if (showSaved) {
            delay(1800)
            savedPlant?.let(onPlantSelected)
        }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(BgColor)
            .statusBarsPadding()
    ) {
        // Breathing gradient blob
        val alpha by rememberInfiniteTransition(label = "blob").animateFloat(
            initialValue = 0.5f, targetValue = 1f,
            animationSpec = infiniteRepeatable(
                tween(6000, easing = FastOutSlowInEasing), RepeatMode.Reverse
            ), label = "a"
        )
        Box(
            modifier = Modifier
                .size(480.dp)
                .offset(x = 80.dp, y = (-60).dp)
                .align(Alignment.TopEnd)
                .background(
                    brush = androidx.compose.ui.graphics.Brush.radialGradient(
                        listOf(GreenColor.copy(alpha = 0.18f * alpha), Color.Transparent)
                    ),
                    shape = CircleShape,
                )
        )

        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = 28.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Spacer(Modifier.height(48.dp))

            Text(
                "What are you growing?",
                color = TextColor,
                fontSize = 26.sp,
                fontWeight = FontWeight.Bold,
                letterSpacing = (-0.52).sp,
                textAlign = TextAlign.Center,
            )
            Spacer(Modifier.height(8.dp))
            Text(
                "Thimar will tune alerts and thresholds\nfor your chosen plant.",
                color = Text2Color,
                fontSize = 13.sp,
                textAlign = TextAlign.Center,
                lineHeight = 19.sp,
            )

            Spacer(Modifier.height(36.dp))

            // 2×2 plant grid
            val plants = AppData.thresholds
            Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
                plants.chunked(2).forEach { row ->
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(14.dp),
                    ) {
                        row.forEach { plant ->
                            PlantCard(
                                plant = plant,
                                isSelected = selected == plant.name,
                                modifier = Modifier.weight(1f),
                                onClick = { selected = plant.name },
                            )
                        }
                        // pad last row if odd number
                        if (row.size == 1) Spacer(Modifier.weight(1f))
                    }
                }
            }

            Spacer(Modifier.weight(1f))

            AppButton(
                text = "Continue",
                enabled = selected != null,
                onClick = {
                    selected?.let {
                        savedPlant = it
                        showSaved = true
                    }
                },
            )
            Spacer(Modifier.height(36.dp))
        }

        // Animated "plant saved" overlay
        AnimatedVisibility(
            visible = showSaved,
            enter = fadeIn(),
            exit = fadeOut(),
            modifier = Modifier.fillMaxSize(),
        ) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(BgColor.copy(alpha = 0.92f)),
                contentAlignment = Alignment.Center,
            ) {
                PlantSavedAnimation(
                    plantEmoji = AppData.thresholds.find { it.name == savedPlant }?.emoji ?: "🌱",
                    plantName  = savedPlant ?: "",
                )
            }
        }
    }
}

@Composable
private fun PlantSavedAnimation(plantEmoji: String, plantName: String) {
    val scale by animateFloatAsState(
        targetValue = 1f,
        animationSpec = spring(dampingRatio = Spring.DampingRatioMediumBouncy, stiffness = Spring.StiffnessMedium),
        label = "scale",
    )
    val ringScale by rememberInfiniteTransition(label = "ring").animateFloat(
        initialValue = 1f, targetValue = 1.4f,
        animationSpec = infiniteRepeatable(tween(900, easing = FastOutSlowInEasing), RepeatMode.Reverse),
        label = "rs",
    )

    Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(20.dp),
    ) {
        Box(contentAlignment = Alignment.Center) {
            Box(
                modifier = Modifier
                    .size(110.dp * ringScale)
                    .background(GreenColor.copy(alpha = 0.08f), CircleShape)
            )
            Box(
                modifier = Modifier
                    .size(88.dp)
                    .scale(scale)
                    .background(GreenColor, CircleShape),
                contentAlignment = Alignment.Center,
            ) {
                Icon(Icons.Filled.Check, contentDescription = null,
                    tint = DarkLeafGreen, modifier = Modifier.size(44.dp))
            }
        }
        Text(plantEmoji, fontSize = 40.sp)
        Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Text("Plant saved!", color = GreenColor, fontSize = 22.sp, fontWeight = FontWeight.Bold)
            Text(plantName, color = Text2Color, fontSize = 14.sp, fontWeight = FontWeight.Medium)
        }
    }
}

@Composable
private fun PlantCard(
    plant: PlantThreshold,
    isSelected: Boolean,
    modifier: Modifier = Modifier,
    onClick: () -> Unit,
) {
    val borderColor by animateColorAsState(
        if (isSelected) GreenColor else BorderColor,
        animationSpec = tween(200),
        label = "border",
    )
    val bgColor by animateColorAsState(
        if (isSelected) GreenColor.copy(alpha = 0.10f) else SurfaceColor,
        animationSpec = tween(200),
        label = "bg",
    )

    Column(
        modifier = modifier
            .clip(RoundedCornerShape(16.dp))
            .background(bgColor, RoundedCornerShape(16.dp))
            .border(1.dp, borderColor, RoundedCornerShape(16.dp))
            .clickable(onClick = onClick)
            .padding(16.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        // Emoji badge
        Box(
            modifier = Modifier
                .size(54.dp)
                .background(
                    if (isSelected) GreenColor.copy(alpha = 0.15f) else BgColor,
                    RoundedCornerShape(14.dp),
                ),
            contentAlignment = Alignment.Center,
        ) {
            Text(plant.emoji, fontSize = 28.sp)
        }

        Text(
            plant.name,
            color = if (isSelected) GreenColor else TextColor,
            fontSize = 14.sp,
            fontWeight = FontWeight.Bold,
            textAlign = TextAlign.Center,
        )

        // pH range
        Text(
            "pH ${plant.phMin}–${plant.phMax}",
            color = Text2Color,
            fontSize = 11.sp,
            fontWeight = FontWeight.Medium,
        )
        // TDS range
        Text(
            "${plant.tdsMin}–${plant.tdsMax} ppm",
            color = Text3Color,
            fontSize = 11.sp,
        )

        // Selection indicator dot
        Box(
            modifier = Modifier
                .size(8.dp)
                .background(
                    if (isSelected) GreenColor else Color.Transparent,
                    CircleShape,
                )
        )
    }
}
