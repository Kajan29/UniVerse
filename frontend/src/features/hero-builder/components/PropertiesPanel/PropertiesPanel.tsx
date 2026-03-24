/**
 * PropertiesPanel - Main properties panel for Hero Builder
 *
 * Shows property editors based on the type of selected element.
 * Also includes common properties like position, size, and canvas settings.
 */

import React from 'react';
import { Settings, Square, Move, RotateCw, Maximize2, Paintbrush } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  CanvasElement,
  ElementProperties,
  isTextProperties,
  isImageProperties,
  isButtonProperties,
  AnimationType,
} from '../../types';
import { TextPropertiesEditor } from './TextProperties';
import { ImagePropertiesEditor } from './ImageProperties';
import { ButtonPropertiesEditor } from './ButtonProperties';

interface PropertiesPanelProps {
  selectedElement: CanvasElement | null;
  canvasBackgroundColor: string;
  canvasBackgroundImage?: string;
  gridSize: number;
  onUpdateElement: (updates: Partial<CanvasElement>) => void;
  onUpdateElementProperties: (updates: Partial<ElementProperties>) => void;
  onSetCanvasBackground: (color: string) => void;
  onSetCanvasBackgroundImage: (url: string | undefined) => void;
  onSetGridSize: (size: number) => void;
}

const ANIMATION_OPTIONS: { value: AnimationType; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'fade', label: 'Fade In' },
  { value: 'slide-left', label: 'Slide from Left' },
  { value: 'slide-right', label: 'Slide from Right' },
  { value: 'slide-up', label: 'Slide Up' },
  { value: 'slide-down', label: 'Slide Down' },
  { value: 'scale', label: 'Scale In' },
];

export const PropertiesPanel: React.FC<PropertiesPanelProps> = ({
  selectedElement,
  canvasBackgroundColor,
  canvasBackgroundImage,
  gridSize,
  onUpdateElement,
  onUpdateElementProperties,
  onSetCanvasBackground,
  onSetCanvasBackgroundImage,
  onSetGridSize,
}) => {
  // Render element-specific properties
  const renderElementProperties = () => {
    if (!selectedElement) return null;

    const { properties, type } = selectedElement;

    if (type === 'text' && isTextProperties(properties)) {
      return (
        <TextPropertiesEditor
          properties={properties}
          onChange={onUpdateElementProperties}
        />
      );
    }

    if (type === 'image' && isImageProperties(properties)) {
      return (
        <ImagePropertiesEditor
          properties={properties}
          onChange={onUpdateElementProperties}
        />
      );
    }

    if (type === 'button' && isButtonProperties(properties)) {
      return (
        <ButtonPropertiesEditor
          properties={properties}
          onChange={onUpdateElementProperties}
        />
      );
    }

    return null;
  };

  // Common transform properties
  const renderTransformProperties = () => {
    if (!selectedElement) return null;

    return (
      <div className="space-y-4">
        {/* Element Name */}
        <div className="space-y-2">
          <Label>Name</Label>
          <Input
            value={selectedElement.name}
            onChange={(e) => onUpdateElement({ name: e.target.value })}
            placeholder="Element name..."
          />
        </div>

        {/* Position */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Move className="w-4 h-4" />
            Position
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-xs">X</Label>
              <Input
                type="number"
                value={Math.round(selectedElement.x)}
                onChange={(e) => onUpdateElement({ x: parseFloat(e.target.value) || 0 })}
              />
            </div>
            <div>
              <Label className="text-xs">Y</Label>
              <Input
                type="number"
                value={Math.round(selectedElement.y)}
                onChange={(e) => onUpdateElement({ y: parseFloat(e.target.value) || 0 })}
              />
            </div>
          </div>
        </div>

        {/* Size */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Maximize2 className="w-4 h-4" />
            Size
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-xs">Width</Label>
              <Input
                type="number"
                value={Math.round(selectedElement.width)}
                onChange={(e) =>
                  onUpdateElement({ width: Math.max(20, parseFloat(e.target.value) || 20) })
                }
              />
            </div>
            <div>
              <Label className="text-xs">Height</Label>
              <Input
                type="number"
                value={Math.round(selectedElement.height)}
                onChange={(e) =>
                  onUpdateElement({ height: Math.max(20, parseFloat(e.target.value) || 20) })
                }
              />
            </div>
          </div>
        </div>

        {/* Rotation */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-medium">
              <RotateCw className="w-4 h-4" />
              Rotation
            </div>
            <span className="text-sm text-muted-foreground">
              {Math.round(selectedElement.rotation)}°
            </span>
          </div>
          <Slider
            value={[selectedElement.rotation]}
            onValueChange={([value]) => onUpdateElement({ rotation: value })}
            min={-180}
            max={180}
            step={1}
          />
        </div>

        {/* Opacity */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Opacity</Label>
            <span className="text-sm text-muted-foreground">
              {Math.round(selectedElement.opacity * 100)}%
            </span>
          </div>
          <Slider
            value={[selectedElement.opacity * 100]}
            onValueChange={([value]) => onUpdateElement({ opacity: value / 100 })}
            min={0}
            max={100}
            step={1}
          />
        </div>

        {/* Animation */}
        <div className="space-y-2">
          <Label>Animation (Preview)</Label>
          <Select
            value={selectedElement.animation}
            onValueChange={(value: AnimationType) => onUpdateElement({ animation: value })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ANIMATION_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {selectedElement.animation !== 'none' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Duration</Label>
              <span className="text-sm text-muted-foreground">
                {selectedElement.animationDuration}ms
              </span>
            </div>
            <Slider
              value={[selectedElement.animationDuration]}
              onValueChange={([value]) => onUpdateElement({ animationDuration: value })}
              min={100}
              max={2000}
              step={50}
            />
          </div>
        )}
      </div>
    );
  };

  // Canvas settings
  const renderCanvasSettings = () => (
    <div className="space-y-4">
      {/* Background Color */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Paintbrush className="w-4 h-4" />
          Background Color
        </div>
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={canvasBackgroundColor}
            onChange={(e) => onSetCanvasBackground(e.target.value)}
            className="w-10 h-10 rounded border cursor-pointer"
          />
          <Input
            value={canvasBackgroundColor}
            onChange={(e) => onSetCanvasBackground(e.target.value)}
            className="flex-1 font-mono"
          />
        </div>
      </div>

      {/* Background Image */}
      <div className="space-y-2">
        <Label>Background Image URL</Label>
        <Input
          value={canvasBackgroundImage || ''}
          onChange={(e) => onSetCanvasBackgroundImage(e.target.value || undefined)}
          placeholder="https://example.com/image.jpg"
        />
        {canvasBackgroundImage && (
          <button
            onClick={() => onSetCanvasBackgroundImage(undefined)}
            className="text-xs text-red-500 hover:text-red-600"
          >
            Remove background image
          </button>
        )}
      </div>

      {/* Grid Size */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Grid Size</Label>
          <span className="text-sm text-muted-foreground">{gridSize}px</span>
        </div>
        <Slider
          value={[gridSize]}
          onValueChange={([value]) => onSetGridSize(value)}
          min={5}
          max={50}
          step={5}
        />
      </div>
    </div>
  );

  return (
    <div className="h-full flex flex-col border-l bg-white">
      {/* Header */}
      <div className="flex items-center gap-2 p-3 border-b bg-gray-50">
        <Settings className="w-4 h-4" />
        <span className="font-medium text-sm">Properties</span>
      </div>

      {selectedElement ? (
        <Tabs defaultValue="element" className="flex-1 flex flex-col">
          <TabsList className="w-full rounded-none border-b">
            <TabsTrigger value="element" className="flex-1">
              Element
            </TabsTrigger>
            <TabsTrigger value="transform" className="flex-1">
              Transform
            </TabsTrigger>
            <TabsTrigger value="canvas" className="flex-1">
              Canvas
            </TabsTrigger>
          </TabsList>

          <ScrollArea className="flex-1">
            <TabsContent value="element" className="p-4 mt-0">
              {renderElementProperties()}
            </TabsContent>

            <TabsContent value="transform" className="p-4 mt-0">
              {renderTransformProperties()}
            </TabsContent>

            <TabsContent value="canvas" className="p-4 mt-0">
              {renderCanvasSettings()}
            </TabsContent>
          </ScrollArea>
        </Tabs>
      ) : (
        <ScrollArea className="flex-1">
          <div className="p-4">
            <div className="text-center text-muted-foreground text-sm mb-6">
              <Square className="w-12 h-12 mx-auto mb-2 opacity-20" />
              <p>Select an element to edit its properties</p>
            </div>

            <Separator className="my-4" />

            <h3 className="font-medium text-sm mb-4">Canvas Settings</h3>
            {renderCanvasSettings()}
          </div>
        </ScrollArea>
      )}
    </div>
  );
};

export default PropertiesPanel;
