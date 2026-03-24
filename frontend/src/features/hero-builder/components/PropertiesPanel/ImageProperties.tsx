/**
 * ImageProperties - Property editor for image elements
 */

import React, { useRef, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Upload, Link, Image } from 'lucide-react';
import { ImageProperties as ImagePropertiesType } from '../../types';

interface ImagePropertiesEditorProps {
  properties: ImagePropertiesType;
  onChange: (updates: Partial<ImagePropertiesType>) => void;
}

export const ImagePropertiesEditor: React.FC<ImagePropertiesEditorProps> = ({
  properties,
  onChange,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [urlInput, setUrlInput] = useState(properties.src);
  const [showUrlInput, setShowUrlInput] = useState(false);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        onChange({ src: result });
        setUrlInput(result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUrlSubmit = () => {
    onChange({ src: urlInput });
    setShowUrlInput(false);
  };

  return (
    <div className="space-y-4">
      {/* Image Source */}
      <div className="space-y-2">
        <Label>Image Source</Label>

        {/* Preview */}
        <div className="relative w-full h-32 bg-gray-100 rounded-lg overflow-hidden border">
          {properties.src ? (
            <img
              src={properties.src}
              alt="Preview"
              className="w-full h-full object-contain"
            />
          ) : (
            <div className="flex items-center justify-center h-full text-gray-400">
              <Image className="w-8 h-8" />
            </div>
          )}
        </div>

        {/* Upload/URL buttons */}
        <div className="flex gap-2">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileSelect}
            accept="image/*"
            className="hidden"
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            className="flex-1 gap-2"
          >
            <Upload className="w-4 h-4" />
            Upload
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowUrlInput(!showUrlInput)}
            className="flex-1 gap-2"
          >
            <Link className="w-4 h-4" />
            URL
          </Button>
        </div>

        {/* URL Input */}
        {showUrlInput && (
          <div className="flex gap-2">
            <Input
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://example.com/image.jpg"
              className="flex-1"
            />
            <Button size="sm" onClick={handleUrlSubmit}>
              Apply
            </Button>
          </div>
        )}
      </div>

      {/* Object Fit */}
      <div className="space-y-2">
        <Label>Object Fit</Label>
        <Select
          value={properties.objectFit}
          onValueChange={(value: 'cover' | 'contain' | 'fill') =>
            onChange({ objectFit: value })
          }
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="cover">Cover (fill, may crop)</SelectItem>
            <SelectItem value="contain">Contain (fit, may letterbox)</SelectItem>
            <SelectItem value="fill">Fill (stretch)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Opacity */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Opacity</Label>
          <span className="text-sm text-muted-foreground">
            {Math.round(properties.opacity * 100)}%
          </span>
        </div>
        <Slider
          value={[properties.opacity * 100]}
          onValueChange={([value]) => onChange({ opacity: value / 100 })}
          min={0}
          max={100}
          step={1}
        />
      </div>

      {/* Corner Radius */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Corner Radius</Label>
          <span className="text-sm text-muted-foreground">{properties.cornerRadius}px</span>
        </div>
        <Slider
          value={[properties.cornerRadius]}
          onValueChange={([value]) => onChange({ cornerRadius: value })}
          min={0}
          max={100}
          step={1}
        />
      </div>
    </div>
  );
};
