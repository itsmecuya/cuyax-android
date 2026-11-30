package com.cuyax.app.core.designsystem

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import com.cuyax.app.R

val PlusJakartaSansFontFamily = FontFamily(
    Font(R.font.plus_jakarta_sans, FontWeight.Medium),
    Font(R.font.plus_jakarta_sans, FontWeight.SemiBold),
    Font(R.font.plus_jakarta_sans, FontWeight.Bold),
    Font(R.font.plus_jakarta_sans, FontWeight.ExtraBold)
)

val DmSansFontFamily = FontFamily(
    Font(R.font.dm_sans, FontWeight.Normal),
    Font(R.font.dm_sans, FontWeight.Medium),
    Font(R.font.dm_sans, FontWeight.SemiBold),
    Font(R.font.dm_sans, FontWeight.Bold)
)

val JetBrainsMonoFontFamily = FontFamily(
    Font(R.font.jetbrains_mono, FontWeight.Normal),
    Font(R.font.jetbrains_mono, FontWeight.Medium),
    Font(R.font.jetbrains_mono, FontWeight.SemiBold)
)

private val PinkPrimaryLight = Color(0xFFDB2777)
private val PinkPrimaryDark = Color(0xFFF472B6)
private val PinkContainerLight = Color(0xFFFCE7F3)
private val PinkContainerDark = Color(0xFF500724)

private val CuyaxLightColorScheme = lightColorScheme(
    primary = PinkPrimaryLight,
    onPrimary = Color.White,
    primaryContainer = PinkContainerLight,
    onPrimaryContainer = Color(0xFF831843),
    secondary = Color(0xFF52525B),
    onSecondary = Color.White,
    background = Color(0xFFFFFFFF),
    onBackground = Color(0xFF09090B),
    surface = Color(0xFFFFFFFF),
    onSurface = Color(0xFF09090B),
    surfaceVariant = Color(0xFFF4F4F5),
    onSurfaceVariant = Color(0xFF52525B),
    outline = Color(0xFFE4E4E7),
    error = Color(0xFFDC2626),
    onError = Color.White,
    errorContainer = Color(0xFFFEE2E2),
    onErrorContainer = Color(0xFF7F1D1D)
)

private val CuyaxDarkColorScheme = darkColorScheme(
    primary = PinkPrimaryDark,
    onPrimary = Color(0xFF18181B),
    primaryContainer = PinkContainerDark,
    onPrimaryContainer = Color(0xFFFBCFE8),
    secondary = Color(0xFFA1A1AA),
    onSecondary = Color(0xFF09090B),
    background = Color(0xFF09090B),
    onBackground = Color(0xFFFAFAFA),
    surface = Color(0xFF111114),
    onSurface = Color(0xFFFAFAFA),
    surfaceVariant = Color(0xFF18181B),
    onSurfaceVariant = Color(0xFFA1A1AA),
    outline = Color(0xFF27272A),
    error = Color(0xFFF87171),
    onError = Color(0xFF09090B),
    errorContainer = Color(0xFF450A0A),
    onErrorContainer = Color(0xFFFECACA)
)

private val CuyaxTypography = Typography(
    headlineLarge = TextStyle(
        fontFamily = PlusJakartaSansFontFamily,
        fontWeight = FontWeight.Bold,
        fontSize = 30.sp,
        lineHeight = 36.sp,
        letterSpacing = (-0.5).sp
    ),
    headlineMedium = TextStyle(
        fontFamily = PlusJakartaSansFontFamily,
        fontWeight = FontWeight.Bold,
        fontSize = 24.sp,
        lineHeight = 30.sp,
        letterSpacing = (-0.4).sp
    ),
    titleLarge = TextStyle(
        fontFamily = PlusJakartaSansFontFamily,
        fontWeight = FontWeight.SemiBold,
        fontSize = 20.sp,
        lineHeight = 26.sp
    ),
    titleMedium = TextStyle(
        fontFamily = PlusJakartaSansFontFamily,
        fontWeight = FontWeight.SemiBold,
        fontSize = 16.sp,
        lineHeight = 22.sp
    ),
    titleSmall = TextStyle(
        fontFamily = PlusJakartaSansFontFamily,
        fontWeight = FontWeight.SemiBold,
        fontSize = 14.sp,
        lineHeight = 20.sp
    ),
    bodyLarge = TextStyle(
        fontFamily = DmSansFontFamily,
        fontWeight = FontWeight.Normal,
        fontSize = 15.sp,
        lineHeight = 22.sp
    ),
    bodyMedium = TextStyle(
        fontFamily = DmSansFontFamily,
        fontWeight = FontWeight.Normal,
        fontSize = 14.sp,
        lineHeight = 20.sp
    ),
    bodySmall = TextStyle(
        fontFamily = DmSansFontFamily,
        fontWeight = FontWeight.Normal,
        fontSize = 12.sp,
        lineHeight = 16.sp
    ),
    labelLarge = TextStyle(
        fontFamily = DmSansFontFamily,
        fontWeight = FontWeight.SemiBold,
        fontSize = 13.sp,
        lineHeight = 18.sp
    ),
    labelMedium = TextStyle(
        fontFamily = DmSansFontFamily,
        fontWeight = FontWeight.Medium,
        fontSize = 12.sp,
        lineHeight = 16.sp
    ),
    labelSmall = TextStyle(
        fontFamily = JetBrainsMonoFontFamily,
        fontWeight = FontWeight.Medium,
        fontSize = 11.sp,
        lineHeight = 14.sp
    )
)

@Immutable
data class CuyaxStatusColors(
    val completed: Color,
    val completedContainer: Color,
    val failed: Color,
    val failedContainer: Color,
    val retrying: Color,
    val retryingContainer: Color,
    val queued: Color,
    val queuedContainer: Color,
    val warning: Color,
    val warningContainer: Color
)

private val LightStatusColors = CuyaxStatusColors(
    completed = Color(0xFF15803D),
    completedContainer = Color(0xFFDCFCE7),
    failed = Color(0xFFDC2626),
    failedContainer = Color(0xFFFEE2E2),
    retrying = PinkPrimaryLight,
    retryingContainer = PinkContainerLight,
    queued = Color(0xFF52525B),
    queuedContainer = Color(0xFFF4F4F5),
    warning = Color(0xFFB45309),
    warningContainer = Color(0xFFFEF3C7)
)

private val DarkStatusColors = CuyaxStatusColors(
    completed = Color(0xFF4ADE80),
    completedContainer = Color(0xFF052E16),
    failed = Color(0xFFF87171),
    failedContainer = Color(0xFF450A0A),
    retrying = PinkPrimaryDark,
    retryingContainer = PinkContainerDark,
    queued = Color(0xFFA1A1AA),
    queuedContainer = Color(0xFF27272A),
    warning = Color(0xFFFBBF24),
    warningContainer = Color(0xFF451A03)
)

val LocalCuyaxStatusColors = staticCompositionLocalOf { LightStatusColors }

@Composable
fun CuyaxTheme(
    darkTheme: Boolean,
    content: @Composable () -> Unit
) {
    val statusColors = if (darkTheme) DarkStatusColors else LightStatusColors
    CompositionLocalProvider(LocalCuyaxStatusColors provides statusColors) {
        MaterialTheme(
            colorScheme = if (darkTheme) CuyaxDarkColorScheme else CuyaxLightColorScheme,
            typography = CuyaxTypography,
            content = content
        )
    }
}
