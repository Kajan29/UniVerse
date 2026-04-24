/**
 * ButtonProperties - Property editor for button elements
 */

import React from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Bold } from 'lucide-react';
import { ButtonProperties as ButtonPropertiesType, ButtonIcon, FontWeight } from '../../types';

interface ButtonPropertiesEditorProps {
  properties: ButtonPropertiesType;
  onChange: (updates: Partial<ButtonPropertiesType>) => void;
}

// Preset button styles
const BUTTON_PRESETS = [
  { name: 'Primary', bg: '#3B82F6', text: '#FFFFFF', border: 'transparent' },
  { name: 'Secondary', bg: '#6B7280', text: '#FFFFFF', border: 'transparent' },
  { name: 'Success', bg: '#10B981', text: '#FFFFFF', border: 'transparent' },
  { name: 'Danger', bg: '#EF4444', text: '#FFFFFF', border: 'transparent' },
  { name: 'Warning', bg: '#F59E0B', text: '#000000', border: 'transparent' },
  { name: 'Outline', bg: 'transparent', text: '#3B82F6', border: '#3B82F6' },
  { name: 'Ghost', bg: 'transparent', text: '#374151', border: 'transparent' },
  { name: 'Dark', bg: '#1F2937', text: '#FFFFFF', border: 'transparent' },
];

const FONT_FAMILIES = [
  'Arial',
  'Helvetica',
  'Georgia',
  'Verdana',
  'Trebuchet MS',
  'Times New Roman',
  'Impact',
];

const BUTTON_ICON_OPTIONS: { value: ButtonIcon; label: string }[] = [
  { value: 'none', label: 'No Icon' },
  { value: 'arrow-right', label: 'Arrow Right' },
  { value: 'play', label: 'Play' },
  { value: 'calendar', label: 'Calendar' },
  { value: 'image', label: 'Image' },
  { value: 'sparkles', label: 'Sparkles' },
];

export const ButtonPropertiesEditor: React.FC<ButtonPropertiesEditorProps> = ({
  properties,
  onChange,
}) => {
  const applyPreset = (preset: (typeof BUTTON_PRESETS)[0]) => {
    onChange({
      backgroundColor: preset.bg,
      textColor: preset.text,
      borderColor: preset.border,
      borderWidth: preset.border === 'transparent' ? 0 : 2,
    });
  };

  return (
    <div className="space-y-4">
      {/* Button Label */}
      <div className="space-y-2">
        <Label htmlFor="button-label">Label</Label>
        <Input
          id="button-label"
          value={properties.label}
          onChange={(e) => onChange({ label: e.target.value })}
          placeholder="Button text..."
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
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
                <SelectItem key={font} value={font}>
                  {font}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>Icon</Label>
          <Select
            value={properties.icon}
            onValueChange={(value: ButtonIcon) => onChange({ icon: value })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {BUTTON_ICON_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Presets */}
      <div className="space-y-2">
        <Label>Quick Styles</Label>
        <div className="grid grid-cols-4 gap-2">
          {BUTTON_PRESETS.map((preset) => (
            <button
              key={preset.name}
              onClick={() => applyPreset(preset)}
              className="px-2 py-1 text-xs rounded border transition-all hover:scale-105"
              style={{
                backgroundColor: preset.bg === 'transparent' ? '#F3F4F6' : preset.bg,
                color: preset.text,
                borderColor: preset.border === 'transparent' ? '#E5E7EB' : preset.border,
              }}
            >
              {preset.name}
            </button>
          ))}
        </div>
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
          min={10}
          max={36}
          step={1}
        />
      </div>

      {/* Font Weight */}
      <div className="space-y-2">
        <Label>Font Weight</Label>
        <ToggleGroup
          type="single"
          value={properties.fontWeight}
          onValueChange={(value) => value && onChange({ fontWeight: value as FontWeight })}
          className="justify-start"
        >
          <ToggleGroupItem value="normal" aria-label="Normal">
            Normal
          </ToggleGroupItem>
          <ToggleGroupItem value="bold" aria-label="Bold">
            <Bold className="w-4 h-4 mr-1" />
            Bold
          </ToggleGroupItem>
        </ToggleGroup>
      </div>

      {/* Colors */}
      <div className="grid grid-cols-2 gap-4">
        {/* Background Color */}
        <div className="space-y-2">
          <Label>Background</Label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={properties.backgroundColor || '#3B82F6'}
              onChange={(e) => onChange({ backgroundColor: e.target.value })}
              className="w-8 h-8 rounded border cursor-pointer"
            />
            <Input
              value={properties.backgroundColor}
              onChange={(e) => onChange({ backgroundColor: e.target.value })}
              className="flex-1 font-mono text-xs"
            />
          </div>
        </div>

        {/* Text Color */}
        <div className="space-y-2">
          <Label>Text Color</Label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={properties.textColor}
              onChange={(e) => onChange({ textColor: e.target.value })}
              className="w-8 h-8 rounded border cursor-pointer"
            />
            <Input
              value={properties.textColor}
              onChange={(e) => onChange({ textColor: e.target.value })}
              className="flex-1 font-mono text-xs"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Hover Background</Label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={properties.hoverBackgroundColor || properties.backgroundColor}
              onChange={(e) => onChange({ hoverBackgroundColor: e.target.value })}
              className="w-8 h-8 rounded border cursor-pointer"
            />
            <Input
              value={properties.hoverBackgroundColor}
              onChange={(e) => onChange({ hoverBackgroundColor: e.target.value })}
              className="flex-1 font-mono text-xs"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label>Hover Text</Label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={properties.hoverTextColor || properties.textColor}
              onChange={(e) => onChange({ hoverTextColor: e.target.value })}
              className="w-8 h-8 rounded border cursor-pointer"
            />
            <Input
              value={properties.hoverTextColor}
              onChange={(e) => onChange({ hoverTextColor: e.target.value })}
              className="flex-1 font-mono text-xs"
            />
          </div>
        </div>
      </div>

      {/* Border */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Border Width</Label>
          <span className="text-sm text-muted-foreground">{properties.borderWidth}px</span>
        </div>
        <Slider
          value={[properties.borderWidth]}
          onValueChange={([value]) => onChange({ borderWidth: value })}
          min={0}
          max={8}
          step={1}
        />
      </div>

      {properties.borderWidth > 0 && (
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Border Color</Label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={properties.borderColor}
                onChange={(e) => onChange({ borderColor: e.target.value })}
                className="w-8 h-8 rounded border cursor-pointer"
              />
              <Input
                value={properties.borderColor}
                onChange={(e) => onChange({ borderColor: e.target.value })}
                className="flex-1 font-mono text-xs"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Hover Border</Label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={properties.hoverBorderColor || properties.borderColor}
                onChange={(e) => onChange({ hoverBorderColor: e.target.value })}
                className="w-8 h-8 rounded border cursor-pointer"
              />
              <Input
                value={properties.hoverBorderColor}
                onChange={(e) => onChange({ hoverBorderColor: e.target.value })}
                className="flex-1 font-mono text-xs"
              />
            </div>
          </div>
        </div>
      )}

      {/* Border Radius */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Border Radius</Label>
          <span className="text-sm text-muted-foreground">{properties.borderRadius}px</span>
        </div>
        <Slider
          value={[properties.borderRadius]}
          onValueChange={([value]) => onChange({ borderRadius: value })}
          min={0}
          max={50}
          step={1}
        />
      </div>

      {/* Padding */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Padding X</Label>
            <span className="text-xs text-muted-foreground">{properties.paddingX}px</span>
          </div>
          <Slider
            value={[properties.paddingX]}
            onValueChange={([value]) => onChange({ paddingX: value })}
            min={0}
            max={60}
            step={2}
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Padding Y</Label>
            <span className="text-xs text-muted-foreground">{properties.paddingY}px</span>
          </div>
          <Slider
            value={[properties.paddingY]}
            onValueChange={([value]) => onChange({ paddingY: value })}
            min={0}
            max={40}
            step={2}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Button Link</Label>
        <Input
          value={properties.linkUrl}
          onChange={(e) => onChange({ linkUrl: e.target.value })}
          placeholder="/about or https://example.com"
        />
      </div>

      <div className="flex items-center justify-between rounded-md border px-3 py-2">
        <div>
          <p className="text-sm font-medium">Open in new tab</p>
          <p className="text-xs text-muted-foreground">Useful for external links.</p>
        </div>
        <Switch
          checked={properties.openInNewTab}
          onCheckedChange={(checked) => onChange({ openInNewTab: checked })}
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Button Shadow</Label>
          <span className="text-sm text-muted-foreground">{properties.shadowBlur}px</span>
        </div>
        <Slider
          value={[properties.shadowBlur]}
          onValueChange={([value]) => onChange({ shadowBlur: value })}
          min={0}
          max={30}
          step={1}
        />
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={properties.shadowColor}
            onChange={(e) => onChange({ shadowColor: e.target.value })}
            className="w-8 h-8 rounded border cursor-pointer"
          />
          <Input
            value={properties.shadowColor}
            onChange={(e) => onChange({ shadowColor: e.target.value })}
            className="flex-1 font-mono text-xs"
          />
        </div>
      </div>
    </div>
  );
};
