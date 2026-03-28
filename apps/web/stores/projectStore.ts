'use client';
import { create } from 'zustand';

export interface ProjectSummary {
  id: string;
  name: string;
  status: string;
  model: string;
  trackOption: string;
  progress: number;
  ownerId: string;
}

interface ProjectState {
  selectedProject: ProjectSummary | null;
  setSelectedProject: (project: ProjectSummary | null) => void;
}

export const useProjectStore = create<ProjectState>()((set) => ({
  selectedProject: null,
  setSelectedProject: (project) => set({ selectedProject: project }),
}));
