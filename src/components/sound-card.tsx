import { Pause, Play, Volume2 } from "lucide-react";
import { Badge } from "./ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { SoundFile } from "@/app/page";
import { Button } from "./ui/button";
import { SoundMapping } from "@/lib/types/sound-mapping";

interface SoundCardProps {
  // label: string
  // description: string
  soundMapping: SoundMapping;
  soundFiles: SoundFile[];
  onSelect: (value: SoundFile) => void;
  playSound: (audioUrl: string, fileName: string) => void;
  isCurrentlyPlaying: boolean;
}

export function SoundCard({
  soundMapping,
  onSelect,
  soundFiles,
  playSound,
  isCurrentlyPlaying,
}: SoundCardProps) {
  const mappedFile = soundFiles.find(
    (x) => x.originalName == soundMapping.soundFileName
  );

  return (
    <Card className="relative">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">{soundMapping.label}</CardTitle>
          {mappedFile && (
            <Badge variant="secondary" className="bg-primary/20 text-primary">
              Mapped
            </Badge>
          )}
        </div>
        <CardDescription className="text-sm">
          {soundMapping.description}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Placeholder image slot */}
        <div className="aspect-video bg-muted rounded-md flex items-center justify-center border-2 border-dashed border-border">
          <div className="text-center">
            <Volume2 className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
            <p className="text-xs text-muted-foreground">Rarity Preview</p>
          </div>
        </div>

        {/* File mapping */}
        <Select
          value={mappedFile?.originalName || ""}
          onValueChange={(val: string) => {
            const file = soundFiles.find((x) => x.originalName === val);
            if (file) {
              onSelect(file);
            }
          }}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Select audio file..." />
          </SelectTrigger>
          <SelectContent>
            {soundFiles.map((file, index) => (
              <SelectItem key={index} value={file.originalName}>
                {file.originalName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Play button */}
        {mappedFile && (
          <Button
            variant="outline"
            size="sm"
            className="w-full bg-transparent"
            onClick={() =>
              playSound(mappedFile.audioUrl!, mappedFile.originalName)
            }
          >
            {isCurrentlyPlaying ? (
              <Pause className="h-4 w-4 mr-2" />
            ) : (
              <Play className="h-4 w-4 mr-2" />
            )}
            {isCurrentlyPlaying ? "Pause" : "Preview"}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
