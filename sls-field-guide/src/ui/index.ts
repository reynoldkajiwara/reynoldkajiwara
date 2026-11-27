/** The shared component library. Catalogue and usage: src/ui/README.md. */
export { Icon, ICON_NAMES } from './Icon';
export type { IconName, IconProps } from './Icon';

export { Page, PageHeader, Section, Prose, Stack, Cluster } from './layout';
export type { PageProps, PageHeaderProps, SectionProps, ProseProps, StackProps, ClusterProps, Gap } from './layout';

export { Button, IconButton, Chip, Tag, Segmented, Toggle, InlineConfirm } from './controls';
export type {
  ButtonProps, ButtonVariant, IconButtonProps, ChipProps, TagProps, Tone, SegmentedProps, SegmentedOption,
  ToggleProps, InlineConfirmProps,
} from './controls';

export { TextInput, TextArea, RadioCards } from './fields';
export type {
  TextInputProps, TextAreaProps, RadioCardsProps, RadioCardsSingleProps, RadioCardsMultiProps, RadioCardOption,
} from './fields';

export { Meter, Ring, EmptyState, StatLine, SaveStatus } from './feedback';
export type { MeterProps, RingProps, EmptyStateProps, StatLineProps, SaveStatusProps } from './feedback';

export { Sheet } from './Sheet';
export type { SheetProps } from './Sheet';

export { toast, dismissToast, ToastHost } from './toasts';
export type { ToastKind, ToastOptions } from './toasts';

export {
  StrandMark, StrandTabs, MasteryMark, MASTERY_LABEL, ConceptRow, ConceptLink, PersonChip, SourceList, TermList,
  Highlight, ExampleBlock, SayIt, Callout, strandShort, strandTitle,
} from './domain';
export type {
  StrandMarkProps, StrandTabsProps, MasteryMarkProps, ConceptRowProps, ConceptLinkProps, PersonChipProps,
  SourceListProps, TermListProps, HighlightProps, ExampleBlockProps, SayItProps, CalloutProps, CalloutKind,
} from './domain';

export { searchOpen, openSearch, closeSearch } from './search-state';
export { focusBar, useFocusBar } from './focus-state';
export type { FocusBarState } from './focus-state';
