"use client";

import type React from "react";
import { z } from "zod";

import { useState, useRef, useCallback } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Upload,
  Download,
  RotateCcw,
  FileAudio,
  Play,
  Pause,
  X,
} from "lucide-react";
import { toast } from "sonner";
import JSZip from "jszip";
import { SoundCard } from "@/components/sound-card";
import { SoundMapping, soundMappingSchema } from "@/lib/types/sound-mapping";
import DragDropWrapper from "@/components/ui/drag-drop-wrapper";

export interface SoundFile {
  file: File;
  originalName: string;
  audioUrl?: string;
}

const initialMapping: SoundMapping[] = [
  {
    key: "1maybevaluable.mp3",
    label: "Maybe Valuable",
    description: "Low-tier valuable items",
    soundFileName: null,
  },
  {
    key: "2currency.mp3",
    label: "Currency",
    description: "Currency items",
    soundFileName: null,
  },
  {
    key: "3uniques.mp3",
    label: "Uniques",
    description: "Unique items",
    soundFileName: null,
  },
  {
    key: "4maps.mp3",
    label: "Maps",
    description: "Map items",
    soundFileName: null,
  },
  {
    key: "5highmaps.mp3",
    label: "High Maps",
    description: "High-tier maps",
    soundFileName: null,
  },
  {
    key: "6veryvaluable.mp3",
    label: "Very Valuable",
    description: "High-value items",
    soundFileName: null,
  },
];

export default function SoundEffectManager() {
  const [soundFiles, setSoundFiles] = useState<SoundFile[]>([]);

  function addSoundFiles(newFiles: SoundFile[]) {
    setSoundFiles((prev) => {
      const nameToIndex = new Map(prev.map((f, i) => [f.originalName, i]));
      const updated = [...prev];

      for (const file of newFiles) {
        const index = nameToIndex.get(file.originalName);
        if (index !== undefined) {
          updated.splice(index, 1);
          // Update the map for remaining items after splice.
          nameToIndex.clear();
          updated.forEach((f, i) => nameToIndex.set(f.originalName, i));
        } else {
          updated.push(file);
          nameToIndex.set(file.originalName, updated.length - 1);
        }
      }

      return updated;
    });
  }

  const [isGenerating, setIsGenerating] = useState(false);
  const [currentlyPlaying, setCurrentlyPlaying] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [soundMappings, setSoundMappings] = useState(initialMapping);

  const handleZipFile = async (file: File) => {
    try {
      const zip = await JSZip.loadAsync(file);
      let parsedConfigData: SoundMapping[] | null = null;
      const newFilesFromZip: SoundFile[] = [];
      const entryPromises: Promise<void>[] = [];

      zip.forEach((_, zipEntry) => {
        if (zipEntry.dir) return;

        const entryName = zipEntry.name;

        if (entryName.endsWith(".json")) {
          // Handle config from zip
          entryPromises.push(
            zipEntry.async("text").then((text) => {
              try {
                const configData = JSON.parse(text);
                console.log(configData);
                parsedConfigData = z
                  .array(soundMappingSchema)
                  .parse(configData);
              } catch (error) {
                console.error(`Invalid config in zip: ${error}`);
              }
            })
          );
        } else if (
          entryName.endsWith(".mp3") ||
          entryName.endsWith(".wav") // Add more audio extensions if needed
        ) {
          // Handle audio from zip
          entryPromises.push(
            zipEntry.async("blob").then((blob) => {
              const mimeType = entryName.endsWith(".mp3")
                ? "audio/mpeg"
                : "audio/wav"; // Adjust based on extension
              const audioBlob = new Blob([blob], { type: mimeType });
              const audioUrl = URL.createObjectURL(audioBlob);
              const soundFile: SoundFile = {
                file: new File([audioBlob], entryName, { type: mimeType }),
                originalName: entryName,
                audioUrl,
              };
              newFilesFromZip.push(soundFile);
            })
          );
        }
      });

      await Promise.all(entryPromises);

      if (parsedConfigData) {
        setSoundMappings(parsedConfigData);
        toast.success("Config loaded", {
          description: "Configuration loaded from zip file",
        });
      }
      if (newFilesFromZip.length > 0) {
        addSoundFiles(newFilesFromZip);
        toast.success("Files uploaded", {
          description: `${newFilesFromZip.length} audio file(s) from zip uploaded successfully`,
        });
      }
    } catch (error) {
      toast.error("Error", {
        description: `Failed to process zip file: ${error}`,
      });
    }
  };

  const handleFileUpload = useCallback(
    (files: FileList | null) => {
      if (!files) return;

      const newFiles: SoundFile[] = [];
      const zipPromises: Promise<void>[] = [];

      Array.from(files).forEach((file) => {
        if (file.type === "application/json") {
          // Handle config file
          const reader = new FileReader();
          reader.onload = (e) => {
            try {
              const configData = JSON.parse(e.target?.result as string);
              const parsedConfigData = z
                .array(soundMappingSchema)
                .parse(configData);
              setSoundMappings(parsedConfigData);
              toast.success("Config loaded", {
                description: "Configuration file loaded successfully",
              });
            } catch (error) {
              toast.error("Error", {
                description: `Invalid config file format : ${error}`,
              });
            }
          };
          reader.readAsText(file);
        } else if (
          file.type.startsWith("audio/") ||
          file.name.endsWith(".mp3")
        ) {
          // Handle audio files
          const audioUrl = URL.createObjectURL(file);
          const soundFile: SoundFile = {
            file,
            originalName: file.name,
            audioUrl,
          };
          newFiles.push(soundFile);
        } else if (
          file.type === "application/zip" ||
          file.name.endsWith(".zip")
        ) {
          // Handle zip files
          zipPromises.push(handleZipFile(file));
        }
      });

      if (newFiles.length > 0) {
        addSoundFiles(newFiles);
        toast.success("Files uploaded", {
          description: `${newFiles.length} audio file(s) uploaded successfully`,
        });
      }

      // Wait for all zip processing to complete if any
      if (zipPromises.length > 0) {
        Promise.all(zipPromises).catch((error) => {
          console.error("Zip processing error:", error);
        });
      }
    },
    [setSoundMappings, handleZipFile]
  );

  const onValueChange = (key: string, soundFile: SoundFile) => {
    setSoundMappings((prev) =>
      prev.map((oriSoundMapping) => {
        return {
          ...oriSoundMapping,
          soundFileName:
            oriSoundMapping.key === key
              ? soundFile.originalName
              : oriSoundMapping.soundFileName,
        };
      })
    );
  };

  const removeFile = (fileIndex: number) => {
    const file = soundFiles[fileIndex];
    if (file.audioUrl) {
      URL.revokeObjectURL(file.audioUrl);
    }
    setSoundFiles((prev) => prev.filter((_, index) => index !== fileIndex));

    setSoundMappings((prev) =>
      prev.map((oriSoundMapping) => {
        return {
          ...oriSoundMapping,
          soundFile:
            oriSoundMapping.soundFileName === soundFiles[fileIndex].originalName
              ? null
              : oriSoundMapping.soundFileName,
        };
      })
    );
  };

  const playSound = (audioUrl: string, fileName: string) => {
    if (currentlyPlaying === fileName) {
      audioRef.current?.pause();
      setCurrentlyPlaying(null);
      return;
    }

    if (audioRef.current) {
      audioRef.current.src = audioUrl;
      audioRef.current.play();
      setCurrentlyPlaying(fileName);

      audioRef.current.onended = () => {
        setCurrentlyPlaying(null);
      };
    }
  };

  const generatePackage = async () => {
    setIsGenerating(true);

    try {
      const zip = new JSZip();

      // Add original files
      soundFiles.forEach((soundFile) => {
        zip.file(soundFile.originalName, soundFile.file);
      });

      soundMappings.forEach((soundMapping) => {
        const soundFile = getSoundFile(soundMapping);
        if (soundMapping.soundFileName && soundFile) {
          zip.file(soundMapping.key, soundFile.file);
        }
      });

      // Add config file
      zip.file("sound-config.json", JSON.stringify(soundMappings, null, 2));

      // Generate and download
      const content = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(content);
      const a = document.createElement("a");
      a.href = url;
      a.download = "poe2-sounds.zip";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast.success("Package generated", {
        description: "Your PoE2 sound package has been downloaded",
      });
    } catch (error) {
      toast.error(`Failed to generate package : ${error}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const resetAll = () => {
    soundFiles.forEach((file) => {
      if (file.audioUrl) {
        URL.revokeObjectURL(file.audioUrl);
      }
    });
    setSoundFiles([]);
    setSoundMappings(initialMapping);
    setCurrentlyPlaying(null);
    toast("Reset complete", {
      description: "All files and settings have been cleared",
    });
  };

  const getSoundFile = (soundMapping: SoundMapping) =>
    soundFiles.find((file) => file.originalName === soundMapping.soundFileName);

  const completedMappings = soundMappings.filter(
    (x) => x.soundFileName !== null
  ).length;
  const totalRequired = soundMappings.length;
  const progressPercentage = (completedMappings / totalRequired) * 100;

  return (
    <div className="space-y-6 p-2 m-2">
      {/* Upload Area */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Upload Files
          </CardTitle>
          <CardDescription>
            Drag and drop your MP3 files and config JSON, or click to browse
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DragDropWrapper onFileDrop={handleFileUpload}>
            <div className="border-2 border-dashed border-border rounded-lg p-8 text-center hover:border-primary/50 transition-colors cursor-pointer">
              <FileAudio className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-lg font-medium mb-2">
                Drop files here or click to browse
              </p>
              <p className="text-sm text-muted-foreground">
                Supports MP3 audio files and JSON config files or previously
                exported zip
              </p>
            </div>
          </DragDropWrapper>
        </CardContent>
      </Card>

      {/* Progress */}
      {soundFiles.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Mapping Progress</CardTitle>
            <CardDescription>
              {completedMappings} of {totalRequired} required sounds mapped
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Progress value={progressPercentage} className="mb-2" />
            <p className="text-sm text-muted-foreground">
              {progressPercentage === 100
                ? "All sounds mapped! Ready to generate package."
                : "Map your sounds to the required PoE2 filenames below."}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Sound Mapping */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {soundMappings.map((requiredSound) => {
          return (
            <SoundCard
              key={requiredSound.key}
              soundMapping={requiredSound}
              soundFiles={soundFiles}
              onSelect={(soundFile: SoundFile) =>
                onValueChange(requiredSound.key, soundFile)
              }
              // onValueChange={()=>onValueChange() }
              playSound={playSound}
              isCurrentlyPlaying={false}
            />
          );
        })}
      </div>

      {/* Uploaded Files List */}
      {soundFiles.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Uploaded Files</CardTitle>
            <CardDescription>Manage your uploaded audio files</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {soundFiles.map((file, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 bg-muted rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <FileAudio className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="font-medium text-sm">{file.originalName}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        playSound(file.audioUrl!, file.originalName)
                      }
                    >
                      {currentlyPlaying === file.originalName ? (
                        <Pause className="h-4 w-4" />
                      ) : (
                        <Play className="h-4 w-4" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeFile(index)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Actions */}
      {soundFiles.length > 0 && (
        <div className="flex gap-4 justify-center">
          <Button
            onClick={generatePackage}
            disabled={isGenerating || completedMappings === 0}
            className="min-w-32"
          >
            {isGenerating ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2" />
                Generating...
              </>
            ) : (
              <>
                <Download className="h-4 w-4 mr-2" />
                Download Package
              </>
            )}
          </Button>
          <Button variant="outline" onClick={resetAll}>
            <RotateCcw className="h-4 w-4 mr-2" />
            Reset All
          </Button>
        </div>
      )}

      {/* Hidden audio element for playback */}
      <audio ref={audioRef} />
    </div>
  );
}
