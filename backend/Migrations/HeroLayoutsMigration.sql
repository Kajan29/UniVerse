-- ============================================================================
-- Hero Layouts Table Migration Script
-- ============================================================================
-- This script creates the HeroLayouts table for storing hero image
-- customization layouts. Run this in your SQL Server database.
-- ============================================================================

-- Create the HeroLayouts table
CREATE TABLE IF NOT EXISTS `HeroLayouts` (
    `Id` int NOT NULL AUTO_INCREMENT,
    `Name` varchar(200) NOT NULL,
    `LayoutJson` longtext NOT NULL,
    `IsPublished` tinyint(1) NOT NULL DEFAULT 0,
    `IsDeleted` tinyint(1) NOT NULL DEFAULT 0,
    `CreatedAtUtc` datetime(6) NOT NULL,
    `UpdatedAtUtc` datetime(6) NOT NULL,
    `CreatedByAdminId` int NULL,
    `UpdatedByAdminId` int NULL,
    `ThumbnailUrl` varchar(1000) NULL,
    `Version` int NOT NULL DEFAULT 1,
    PRIMARY KEY (`Id`),
    INDEX `IX_HeroLayouts_IsPublished` (`IsPublished`),
    INDEX `IX_HeroLayouts_IsDeleted_UpdatedAtUtc` (`IsDeleted`, `UpdatedAtUtc`),
    CONSTRAINT `FK_HeroLayouts_Admins_CreatedByAdminId` FOREIGN KEY (`CreatedByAdminId`)
        REFERENCES `admins` (`Id`) ON DELETE SET NULL,
    CONSTRAINT `FK_HeroLayouts_Admins_UpdatedByAdminId` FOREIGN KEY (`UpdatedByAdminId`)
        REFERENCES `admins` (`Id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- Sample Data (Optional - for testing)
-- ============================================================================

-- Insert a sample layout
INSERT INTO `HeroLayouts` (`Name`, `LayoutJson`, `IsPublished`, `IsDeleted`, `CreatedAtUtc`, `UpdatedAtUtc`, `Version`)
VALUES (
    'Welcome Hero',
    '{
        "name": "Welcome Hero",
        "elements": [
            {
                "id": "element_1",
                "type": "text",
                "name": "Main Heading",
                "x": 100,
                "y": 200,
                "width": 600,
                "height": 80,
                "rotation": 0,
                "scaleX": 1,
                "scaleY": 1,
                "opacity": 1,
                "visible": true,
                "locked": false,
                "animation": "fade",
                "animationDuration": 500,
                "zIndex": 1,
                "properties": {
                    "content": "Welcome to Universe",
                    "fontSize": 48,
                    "fontFamily": "Arial",
                    "fontWeight": "bold",
                    "color": "#FFFFFF",
                    "align": "center",
                    "lineHeight": 1.2
                }
            },
            {
                "id": "element_2",
                "type": "text",
                "name": "Subtitle",
                "x": 100,
                "y": 290,
                "width": 600,
                "height": 50,
                "rotation": 0,
                "scaleX": 1,
                "scaleY": 1,
                "opacity": 0.9,
                "visible": true,
                "locked": false,
                "animation": "slide-up",
                "animationDuration": 600,
                "zIndex": 2,
                "properties": {
                    "content": "Your complete university hub",
                    "fontSize": 24,
                    "fontFamily": "Arial",
                    "fontWeight": "normal",
                    "color": "#E5E7EB",
                    "align": "center",
                    "lineHeight": 1.4
                }
            },
            {
                "id": "element_3",
                "type": "button",
                "name": "CTA Button",
                "x": 340,
                "y": 380,
                "width": 160,
                "height": 50,
                "rotation": 0,
                "scaleX": 1,
                "scaleY": 1,
                "opacity": 1,
                "visible": true,
                "locked": false,
                "animation": "scale",
                "animationDuration": 400,
                "zIndex": 3,
                "properties": {
                    "label": "Get Started",
                    "fontSize": 16,
                    "fontWeight": "bold",
                    "textColor": "#1F2937",
                    "backgroundColor": "#FBBF24",
                    "borderRadius": 8,
                    "borderWidth": 0,
                    "borderColor": "#000000",
                    "paddingX": 24,
                    "paddingY": 12
                }
            }
        ],
        "canvasWidth": 1200,
        "canvasHeight": 600,
        "backgroundColor": "#1F2937",
        "gridSize": 10
    }',
    0,
    0,
    UTC_TIMESTAMP(),
    UTC_TIMESTAMP(),
    1
);
