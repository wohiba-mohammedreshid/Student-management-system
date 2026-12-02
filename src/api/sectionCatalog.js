import { sectionCatalog as DEFAULT_SECTIONS } from '../data/mockData';

const CLASSES_STORAGE_KEY = 'student-management-system.classes.v1';

export const sectionCatalog = DEFAULT_SECTIONS;

export function getSectionNames() {
  if (typeof window === 'undefined' || !window.localStorage) return [...DEFAULT_SECTIONS];
  try {
    const savedClasses = JSON.parse(window.localStorage.getItem(CLASSES_STORAGE_KEY) || 'null');
    if (Array.isArray(savedClasses)) {
      return savedClasses.map((schoolClass) => schoolClass.name).filter(Boolean);
    }
  } catch {
    return [...DEFAULT_SECTIONS];
  }
  return [...DEFAULT_SECTIONS];
}
