/**
 * TextProperties - Property editor for text elements
 */

import React from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { AlignLeft, AlignCenter, AlignRight, Bold } from 'lucide-react';
import { TextProperties as TextPropertiesType, TextAlign, FontWeight } from '../../types';

interface TextPropertiesEditorProps {
  properties: TextPropertiesType;
  onChange: (updates: Partial<TextPropertiesType>) => void;
}

const FONT_FAMILIES = [
  'Arial',
  'Helvetica',
  'Times New Roman',
  'Georgia',
  'Verdana',
  'Courier New',
  'Impact',
  'Comic Sans MS',
  'Trebuchet MS',
  'Palatino Linotype',
];

export const TextPropertiesEditor: React.FC<TextPropertiesEditorProps> = ({
  properties,
  onChange,
}) => {
  return (
    <div className="space-y-4">
      {/* Content */}
      <div className="space-y-2">
        <Label htmlFor="text-content">Content</Label>
        <textarea
          id="text-content"
          value={properties.content}
          onChange={(e) => onChange({ content: e.target.value })}
          className="w-full min-h-[80px] px-3 py-2 text-sm border rounded-md resize-y focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Enter text content..."
        />
      </div>

      {/* Font Family */}
      <div className="space-y-2">
        <Label>Font Family</Label>
        <Select
          value={properties.fontFamily}
          onValueChange={(value) => onChange({ fontFamily: value })}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {FONT_FAMILIES.map((font) => (
              <SelectItem key={font} value={font} style={{ fontFamily: font }}>
                {font}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Font Size */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Font Size</Label>
          <span className="text-sm text-muted-foreground">{properties.fontSize}px</span>
        </div>
        <Slider
          value={[properties.fontSize]}
          onValueChange={([value]) => onChange({ fontSize: value })}
          min={8}
          max={120}
          step={1}
        />
      </div>

      {/* Font Weight & Alignment */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Weight</Label>
          <ToggleGroup
            type="single"
            value={properties.fontWeight}
            onValueChange={(value) => value && onChange({ fontWeight: value as FontWeight })}
            className="justify-start"
          >
            <ToggleGroupItem value="normal" aria-label="Normal">
              Aa
            </ToggleGroupItem>
            <ToggleGroupItem value="bold" aria-label="Bold">
              <Bold className="w-4 h-4" />
            </ToggleGroupItem>
          </ToggleGroup>
        </div>

        <div className="space-y-2">
          <Label>Alignment</Label>
          <ToggleGroup
            type="single"
            value={properties.align}
            onValueChange={(value) => value && onChange({ align: value as TextAlign })}
            className="justify-start"
          >
            <ToggleGroupItem value="left" aria-label="Align left">
              <AlignLeft className="w-4 h-4" />
            </ToggleGroupItem>
            <ToggleGroupItem value="center" aria-label="Align center">
              <AlignCenter className="w-4 h-4" />
            </ToggleGroupItem>
            <ToggleGroupItem value="right" aria-label="Align right">
              <AlignRight className="w-4 h-4" />
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
      </div>

      {/* Text Color */}
      <div className="space-y-2">
        <Label>Color</Label>
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={properties.color}
            onChange={(e) => onChange({ color: e.target.value })}
            className="w-10 h-10 rounded border cursor-pointer"
          />
          <Input
            value={properties.color}
            onChange={(e) => onChange({ color: e.target.value })}
            className="flex-1 font-mono"
            placeholder="#000000"
          />
        </div>
      </div>

      {/* Line Height */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Line Height</Label>
          <span className="text-sm text-muted-foreground">{properties.lineHeight.toFixed(1)}</span>
        </div>
        <Slider
          value={[properties.lineHeight * 10]}
          onValueChange={([value]) => onChange({ lineHeight: value / 10 })}
          min={8}
          max={30}
          step={1}
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Letter Spacing</Label>
          <span className="text-sm text-muted-foreground">{properties.letterSpacing}px</span>
        </div>
        <Slider
          value={[properties.letterSpacing]}
          onValueChange={([value]) => onChange({ letterSpacing: value })}
          min={-2}
          max={20}
          step={1}
        />
      </div>

      <div className="space-y-2">
        <Label>Text Shadow</Label>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={properties.shadowColor}
              onChange={(e) => onChange({ shadowColor: e.target.value })}
              className="w-10 h-10 rounded border cursor-pointer"
            />
            <Input
              value={properties.shadowColor}
              onChange={(e) => onChange({ shadowColor: e.target.value })}
              className="font-mono text-xs"
            />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Blur</span>
              <span className="text-sm text-muted-foreground">{properties.shadowBlur}px</span>
            </div>
            <Slider
              value={[properties.shadowBlur]}
              onValueChange={([value]) => onChange({ shadowBlur: value })}
              min={0}
              max={30}
              step={1}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-xs">Offset X</Label>
            <Input
              type="number"
              value={properties.shadowOffsetX}
              onChange={(e) => onChange({ shadowOffsetX: Number(e.target.value) || 0 })}
            />
          </div>
          <div>
            <Label className="text-xs">Offset Y</Label>
            <Input
              type="number"
              value={properties.shadowOffsetY}
              onChange={(e) => onChange({ shadowOffsetY: Number(e.target.value) || 0 })}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
