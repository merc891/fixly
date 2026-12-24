import { createContext } from 'react'

/** Available when the setup workspace can keep both tab panels mounted. */
export const PostbackFieldsNavigation = createContext<(() => void) | undefined>(undefined)
