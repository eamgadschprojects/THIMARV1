package com.example.thimarv1.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable

private val AppColorScheme = darkColorScheme(
    background       = BgColor,
    onBackground     = TextColor,
    surface          = SurfaceColor,
    surfaceVariant   = ElevatedColor,
    onSurface        = TextColor,
    onSurfaceVariant = Text2Color,
    primary          = GreenColor,
    onPrimary        = DarkLeafGreen,
    secondary        = BlueColor,
    onSecondary      = TextColor,
    tertiary         = AmberColor,
    onTertiary       = TextColor,
    error            = RedColor,
    onError          = TextColor,
    outline          = BorderColor,
)

@Composable
fun THIMARV1Theme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = AppColorScheme,
        typography  = AppTypography,
        content     = content,
    )
}
