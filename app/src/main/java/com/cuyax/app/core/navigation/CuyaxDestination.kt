package com.cuyax.app.core.navigation

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Build
import androidx.compose.material.icons.filled.Download
import androidx.compose.material.icons.filled.FolderOpen
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.outlined.BrightnessAuto
import androidx.compose.material.icons.outlined.Build
import androidx.compose.material.icons.outlined.DarkMode
import androidx.compose.material.icons.outlined.Download
import androidx.compose.material.icons.outlined.FolderOpen
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.LightMode
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.NavigationRail
import androidx.compose.material3.NavigationRailItem
import androidx.compose.material3.NavigationRailItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.VerticalDivider
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.navigation.NavDestination.Companion.hierarchy
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.cuyax.app.core.model.AppLanguage
import com.cuyax.app.core.model.ThemeMode
import com.cuyax.app.feature.downloads.DownloadsScreen
import com.cuyax.app.feature.gallery.GalleryScreen
import com.cuyax.app.feature.home.HomeScreen
import com.cuyax.app.feature.settings.SettingsScreen
import com.cuyax.app.feature.settings.SettingsViewModel
import com.cuyax.app.feature.tools.ToolsScreen

enum class CuyaxDestination(
    val route: String,
    val labelEn: String,
    val labelId: String,
    val outlinedIcon: ImageVector,
    val filledIcon: ImageVector
) {
    HOME("home", "Home", "Beranda", Icons.Outlined.Home, Icons.Filled.Home),
    DOWNLOADS("downloads", "Downloads", "Unduhan", Icons.Outlined.Download, Icons.Filled.Download),
    TOOLS("tools", "Tools", "Alat", Icons.Outlined.Build, Icons.Filled.Build),
    GALLERY("gallery", "Gallery", "Galeri", Icons.Outlined.FolderOpen, Icons.Filled.FolderOpen),
    SETTINGS("settings", "Settings", "Pengaturan", Icons.Outlined.Settings, Icons.Filled.Settings)
}

@Composable
fun CuyaxAppShell(
    initialSharedUrl: String?,
    settingsViewModel: SettingsViewModel
) {
    val navController = rememberNavController()
    val navBackStackEntry by navController.currentBackStackEntryAsState()
    val currentDestination = navBackStackEntry?.destination
    val settingsState by settingsViewModel.uiState.collectAsState()
    val isId = settingsState.language == AppLanguage.INDONESIAN

    val themeLabel = when (settingsState.themeMode) {
        ThemeMode.SYSTEM -> if (isId) "Sistem" else "System"
        ThemeMode.LIGHT -> if (isId) "Terang" else "Light"
        ThemeMode.DARK -> if (isId) "Gelap" else "Dark"
    }
    val themeIcon = when (settingsState.themeMode) {
        ThemeMode.SYSTEM -> Icons.Outlined.BrightnessAuto
        ThemeMode.LIGHT -> Icons.Outlined.LightMode
        ThemeMode.DARK -> Icons.Outlined.DarkMode
    }

    val navigateTo: (CuyaxDestination) -> Unit = { destination ->
        navController.navigate(destination.route) {
            popUpTo(navController.graph.findStartDestination().id) {
                saveState = true
            }
            launchSingleTop = true
            restoreState = true
        }
    }

    BoxWithConstraints(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
    ) {
        val useRail = maxWidth >= 600.dp

        if (useRail) {
            Row(modifier = Modifier.fillMaxSize()) {
                NavigationRail(
                    modifier = Modifier
                        .fillMaxHeight()
                        .windowInsetsPadding(WindowInsets.statusBars)
                        .windowInsetsPadding(WindowInsets.navigationBars),
                    containerColor = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.55f),
                    header = {
                        Column(
                            horizontalAlignment = Alignment.CenterHorizontally,
                            modifier = Modifier.padding(vertical = 12.dp, horizontal = 8.dp)
                        ) {
                            Text(
                                text = "CUYAX",
                                style = MaterialTheme.typography.titleMedium,
                                fontWeight = FontWeight.ExtraBold,
                                color = MaterialTheme.colorScheme.onBackground
                            )
                        }
                    }
                ) {
                    CuyaxDestination.entries.forEach { destination ->
                        val selected = currentDestination?.hierarchy?.any {
                            it.route == destination.route
                        } == true
                        val label = if (isId) destination.labelId else destination.labelEn
                        NavigationRailItem(
                            selected = selected,
                            onClick = { navigateTo(destination) },
                            modifier = Modifier.testTag("nav_${destination.route}"),
                            icon = {
                                Icon(
                                    imageVector = if (selected) destination.filledIcon else destination.outlinedIcon,
                                    contentDescription = label
                                )
                            },
                            label = {
                                Text(
                                    text = label,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            },
                            colors = NavigationRailItemDefaults.colors(
                                selectedIconColor = MaterialTheme.colorScheme.primary,
                                selectedTextColor = MaterialTheme.colorScheme.primary,
                                indicatorColor = MaterialTheme.colorScheme.primaryContainer
                            )
                        )
                    }

                    Spacer(modifier = Modifier.weight(1f))

                    Surface(
                        onClick = settingsViewModel::cycleThemeMode,
                        shape = RoundedCornerShape(12.dp),
                        color = MaterialTheme.colorScheme.surface,
                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
                        modifier = Modifier
                            .padding(horizontal = 8.dp, vertical = 12.dp)
                            .testTag("theme_cycle_button")
                    ) {
                        Column(
                            horizontalAlignment = Alignment.CenterHorizontally,
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 8.dp)
                        ) {
                            Icon(
                                imageVector = themeIcon,
                                contentDescription = themeLabel,
                                tint = MaterialTheme.colorScheme.primary,
                                modifier = Modifier.size(18.dp)
                            )
                            Spacer(modifier = Modifier.height(2.dp))
                            Text(
                                text = themeLabel,
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.primary,
                                maxLines = 1
                            )
                        }
                    }
                }

                VerticalDivider(color = MaterialTheme.colorScheme.outline)

                Box(
                    contentAlignment = Alignment.TopCenter,
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxHeight()
                        .windowInsetsPadding(WindowInsets.statusBars)
                        .windowInsetsPadding(WindowInsets.navigationBars)
                ) {
                    CuyaxNavHost(
                        navController = navController,
                        initialSharedUrl = initialSharedUrl,
                        settingsViewModel = settingsViewModel,
                        settingsState = settingsState,
                        modifier = Modifier
                            .fillMaxSize()
                            .widthIn(max = 960.dp)
                    )
                }
            }
        } else {
            Scaffold(
                contentWindowInsets = WindowInsets(0, 0, 0, 0),
                topBar = {
                    Surface(
                        color = MaterialTheme.colorScheme.surface.copy(alpha = 0.96f),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .windowInsetsPadding(WindowInsets.statusBars)
                                    .height(52.dp)
                                    .padding(horizontal = 20.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                Text(
                                    text = "CUYAX",
                                    style = MaterialTheme.typography.titleMedium,
                                    fontWeight = FontWeight.ExtraBold,
                                    color = MaterialTheme.colorScheme.onSurface
                                )

                                Surface(
                                    onClick = settingsViewModel::cycleThemeMode,
                                    shape = RoundedCornerShape(10.dp),
                                    color = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.45f),
                                    modifier = Modifier.testTag("theme_cycle_button")
                                ) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp)
                                    ) {
                                        Icon(
                                            imageVector = themeIcon,
                                            contentDescription = null,
                                            tint = MaterialTheme.colorScheme.primary,
                                            modifier = Modifier.size(16.dp)
                                        )
                                        Text(
                                            text = themeLabel,
                                            style = MaterialTheme.typography.labelMedium,
                                            color = MaterialTheme.colorScheme.primary
                                        )
                                    }
                                }
                            }
                            HorizontalDivider(color = MaterialTheme.colorScheme.outline)
                        }
                    }
                },
                bottomBar = {
                    Column {
                        HorizontalDivider(color = MaterialTheme.colorScheme.outline)
                        NavigationBar(
                            containerColor = MaterialTheme.colorScheme.surface,
                            windowInsets = WindowInsets.navigationBars
                        ) {
                            CuyaxDestination.entries.forEach { destination ->
                                val selected = currentDestination?.hierarchy?.any {
                                    it.route == destination.route
                                } == true
                                val label = if (isId) destination.labelId else destination.labelEn
                                NavigationBarItem(
                                    selected = selected,
                                    onClick = { navigateTo(destination) },
                                    modifier = Modifier.testTag("nav_${destination.route}"),
                                    icon = {
                                        Icon(
                                            imageVector = if (selected) destination.filledIcon else destination.outlinedIcon,
                                            contentDescription = label
                                        )
                                    },
                                    label = {
                                        Text(
                                            text = label,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                    },
                                    colors = NavigationBarItemDefaults.colors(
                                        selectedIconColor = MaterialTheme.colorScheme.primary,
                                        selectedTextColor = MaterialTheme.colorScheme.primary,
                                        indicatorColor = MaterialTheme.colorScheme.primaryContainer
                                    )
                                )
                            }
                        }
                    }
                }
            ) { innerPadding ->
                CuyaxNavHost(
                    navController = navController,
                    initialSharedUrl = initialSharedUrl,
                    settingsViewModel = settingsViewModel,
                    settingsState = settingsState,
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(innerPadding)
                )
            }
        }
    }
}

@Composable
private fun CuyaxNavHost(
    navController: androidx.navigation.NavHostController,
    initialSharedUrl: String?,
    settingsViewModel: SettingsViewModel,
    settingsState: com.cuyax.app.core.preferences.CuyaxPreferencesState,
    modifier: Modifier = Modifier
) {
    NavHost(
        navController = navController,
        startDestination = CuyaxDestination.HOME.route,
        modifier = modifier
    ) {
        composable(CuyaxDestination.HOME.route) {
            HomeScreen(
                language = settingsState.language,
                initialSharedUrl = initialSharedUrl,
                onOpenDownloads = {
                    navController.navigate(CuyaxDestination.DOWNLOADS.route) {
                        popUpTo(navController.graph.findStartDestination().id) {
                            saveState = true
                        }
                        launchSingleTop = true
                        restoreState = true
                    }
                }
            )
        }
        composable(CuyaxDestination.DOWNLOADS.route) {
            DownloadsScreen(language = settingsState.language)
        }
        composable(CuyaxDestination.TOOLS.route) {
            ToolsScreen(language = settingsState.language)
        }
        composable(CuyaxDestination.GALLERY.route) {
            GalleryScreen(language = settingsState.language)
        }
        composable(CuyaxDestination.SETTINGS.route) {
            SettingsScreen(settingsViewModel = settingsViewModel)
        }
    }
}
