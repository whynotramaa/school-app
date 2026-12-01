import type * as React from 'react';
import type { ModuleName, Status } from '@campus/core/ui';
export type { ModuleName, Status };
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> { variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; size?: 'sm' | 'md' | 'lg'; icon?: string; iconRight?: string; block?: boolean; loading?: boolean }
export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> { icon: string; label: string; variant?: 'outline' | 'filled'; size?: 'sm'; dot?: boolean }
export interface ChipProps { children: React.ReactNode; selected?: boolean; defaultSelected?: boolean; count?: number; icon?: string; onClick?: (e: React.MouseEvent) => void }
export interface SegmentedControlProps { options: { value: string; label: string }[]; value?: string; defaultValue?: string; onChange?: (v: string) => void; label?: string }
export interface TextFieldProps extends React.InputHTMLAttributes<HTMLInputElement> { label?: React.ReactNode; hint?: string; error?: string; icon?: string; suffix?: React.ReactNode }
export interface SearchFieldProps extends React.InputHTMLAttributes<HTMLInputElement> { shortcut?: string }
export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> { label?: string; hint?: string; error?: string; placeholder?: string; options: (string | { value: string; label: string })[] }
export interface CheckboxProps extends React.InputHTMLAttributes<HTMLInputElement> { label?: React.ReactNode; description?: React.ReactNode }
export interface RadioProps extends CheckboxProps {}
export interface SwitchProps extends React.InputHTMLAttributes<HTMLInputElement> { label: React.ReactNode }
export interface OtpInputProps { length?: number; label?: string; onComplete?: (code: string) => void }
export interface FileDropProps { label?: string; hint?: string; accept?: string; multiple?: boolean; files?: { name: string; size: string }[]; onFiles?: (files: File[]) => void; onRemove?: (index: number) => void }
export interface IconProps { name: string; size?: 16 | 20 | 24 | number; selected?: boolean; label?: string; className?: string; style?: React.CSSProperties }
export interface ModuleIconProps { name: ModuleName; size?: number; flat?: boolean; well?: boolean; label?: string }
export interface AvatarProps { name: string; src?: string; size?: number; status?: 'online' | 'away' | 'absent' }
export interface AvatarStackProps { people: string[]; max?: number; size?: number }
export interface BadgeProps { tone?: 'brand' | 'error' | 'success'; children: React.ReactNode }
export interface StatusPillProps { status: Status; children?: React.ReactNode }
export interface TagProps { module?: ModuleName; icon?: string; children: React.ReactNode }
export interface CardProps extends React.HTMLAttributes<HTMLElement> { as?: string; variant?: 'flush' | 'sunken'; selected?: boolean; interactive?: boolean }
export interface ListRowProps { title: React.ReactNode; subtitle?: React.ReactNode; leading?: React.ReactNode; trailing?: React.ReactNode; chevron?: boolean; onClick?: () => void; href?: string }
export interface StatTileProps { label: string; value: React.ReactNode; unit?: string; delta?: string; deltaTone?: 'up' | 'down'; module?: ModuleName; onClick?: () => void }
export interface ProgressBarProps { value: number; label?: string; valueLabel?: string; showValue?: boolean; tone?: string }
export interface ProgressRingProps { value: number; size?: number; stroke?: number; tone?: string; label?: string; children?: React.ReactNode }
export interface SkeletonProps { width?: number | string; height?: number | string; circle?: boolean; radius?: number; lines?: number }
export interface TabBarProps { items: { icon: string; label: string; badge?: number }[]; active?: number; defaultActive?: number; onChange?: (i: number) => void }
export interface SidebarProps { brand?: string; sections: { title?: string; items: { icon: string; label: string; badge?: React.ReactNode; badgeTone?: 'brand' | 'error' | 'success' }[] }[]; active?: string; defaultActive?: string; onChange?: (label: string) => void; collapsed?: boolean; footer?: React.ReactNode }
export interface TopBarProps { title: React.ReactNode; subtitle?: React.ReactNode; eyebrow?: React.ReactNode; onBack?: () => void; actions?: React.ReactNode; variant?: 'mobile' | 'web' }
export interface TabsProps { tabs: (string | { label: string; count?: number })[]; active?: number; defaultActive?: number; onChange?: (i: number) => void }
export interface BreadcrumbsProps { items: { label: string; href?: string }[] }
export interface ToastProps { tone?: 'info' | 'success' | 'error'; children: React.ReactNode; action?: string; onAction?: () => void; animate?: boolean }
export interface BannerProps { tone?: 'info' | 'success' | 'warning' | 'error'; title?: React.ReactNode; children?: React.ReactNode; action?: React.ReactNode; onDismiss?: () => void }
export interface EmptyStateProps { module?: ModuleName; title: string; body?: React.ReactNode; action?: React.ReactNode; className?: string }
export interface SheetProps { open: boolean; title: string; children?: React.ReactNode; footer?: React.ReactNode; onClose?: () => void; variant?: 'sheet' | 'dialog' }
export interface DataTableColumn<T> { key: string; label: string; sortable?: boolean; align?: 'right'; width?: number; render?: (row: T) => React.ReactNode }
export interface DataTableProps<T = any> { columns: DataTableColumn<T>[]; rows: T[]; rowKey?: string; selectable?: boolean; bulkActions?: { label: string; icon?: string; onClick?: (ids: any[]) => void }[]; pageSize?: number; defaultSort?: { key: string; dir: 'asc' | 'desc' }; onRowClick?: (row: T) => void; empty?: React.ReactNode }
export interface AttendanceRollProps { students: { id: string | number; name: string; roll: number; photo?: string; note?: string }[]; title?: string; value?: Record<string, 'present' | 'absent' | 'late' | null>; defaultValue?: Record<string, 'present' | 'absent' | 'late'>; onChange?: (map: Record<string, string | null>) => void }
export interface AttendanceCalendarProps { days: ('present' | 'absent' | 'late' | 'holiday' | 'today' | null)[]; startDay?: number; title?: string }
export interface TimetableDayProps { periods: { time: string; subject: string; teacher?: string; room?: string; module?: ModuleName; state?: 'past' | 'now'; progress?: number; type?: 'break' }[] }
export interface FeeCardProps { title: string; term: string; amount: number; status: 'due' | 'overdue' | 'pending' | 'paid'; due?: string; paidOn?: string; items?: { label: string; amount: number }[]; currency?: string; onPay?: () => void; onReceipt?: () => void }
export interface GradeCardProps { exam: string; meta?: string; overall?: number; subjects: { name: string; score: number; max: number; grade: string }[] }
export interface HomeworkCardProps { subject: string; title: string; teacher?: string; due: string; status?: Status; attachments?: number; onClick?: () => void }
export interface NoticeCardProps { title: string; from: string; date: string; excerpt?: string; category?: string; attachment?: string; unread?: boolean; needsAck?: boolean; module?: ModuleName; onClick?: () => void }
export interface EventCardProps { title: string; day: string; month: string; time?: string; venue?: string; tag?: string; image?: string; module?: ModuleName; onClick?: () => void }
export interface BusTrackerProps { bus: string; route: string; eta: string; status?: Status; live?: boolean; stops: { name: string; time: string; state?: 'done' | 'current' | 'home' }[]; driver?: { name: string; role?: string } }
export interface BusRouteCardProps { bus: string; route: string; driver: string; plate: string; status?: Status; nextStop: string; eta: string; students: number; boarded: number; onClick?: () => void }
export interface StudentCardProps { name: string; grade: string; roll: number; admission?: string; photo?: string; attendance: number; score: number; fees: string; guardian?: { name: string; relation: string; phone: string } }
export interface LeaveRequestCardProps { name: string; role: string; from: string; to: string; days: number; reason: string; status?: 'waiting' | 'approved' | 'rejected'; onDecide?: (s: 'approved' | 'rejected') => void }
export interface ChatBubbleProps { from: 'me' | 'them'; children: React.ReactNode; time?: string; read?: boolean }
export declare function Button(props: ButtonProps): React.ReactElement;
export declare function IconButton(props: IconButtonProps): React.ReactElement;
export declare function Chip(props: ChipProps): React.ReactElement;
export declare function SegmentedControl(props: SegmentedControlProps): React.ReactElement;
export declare function TextField(props: TextFieldProps): React.ReactElement;
export declare function SearchField(props: SearchFieldProps): React.ReactElement;
export declare function Select(props: SelectProps): React.ReactElement;
export declare function Checkbox(props: CheckboxProps): React.ReactElement;
export declare function Radio(props: RadioProps): React.ReactElement;
export declare function Switch(props: SwitchProps): React.ReactElement;
export declare function OtpInput(props: OtpInputProps): React.ReactElement;
export declare function FileDrop(props: FileDropProps): React.ReactElement;
export declare function Icon(props: IconProps): React.ReactElement;
export declare function ModuleIcon(props: ModuleIconProps): React.ReactElement;
export declare function Avatar(props: AvatarProps): React.ReactElement;
export declare function AvatarStack(props: AvatarStackProps): React.ReactElement;
export declare function Badge(props: BadgeProps): React.ReactElement;
export declare function StatusPill(props: StatusPillProps): React.ReactElement;
export declare function Tag(props: TagProps): React.ReactElement;
export declare function Card(props: CardProps): React.ReactElement;
export declare function ListRow(props: ListRowProps): React.ReactElement;
export declare function StatTile(props: StatTileProps): React.ReactElement;
export declare function ProgressBar(props: ProgressBarProps): React.ReactElement;
export declare function ProgressRing(props: ProgressRingProps): React.ReactElement;
export declare function Skeleton(props: SkeletonProps): React.ReactElement;
export declare function TabBar(props: TabBarProps): React.ReactElement;
export declare function Sidebar(props: SidebarProps): React.ReactElement;
export declare function TopBar(props: TopBarProps): React.ReactElement;
export declare function Tabs(props: TabsProps): React.ReactElement;
export declare function Breadcrumbs(props: BreadcrumbsProps): React.ReactElement;
export declare function Toast(props: ToastProps): React.ReactElement;
export declare function Banner(props: BannerProps): React.ReactElement;
export declare function EmptyState(props: EmptyStateProps): React.ReactElement;
export declare function Sheet(props: SheetProps): React.ReactElement;
export declare function DataTable(props: DataTableProps): React.ReactElement;
export declare function AttendanceRoll(props: AttendanceRollProps): React.ReactElement;
export declare function AttendanceCalendar(props: AttendanceCalendarProps): React.ReactElement;
export declare function TimetableDay(props: TimetableDayProps): React.ReactElement;
export declare function FeeCard(props: FeeCardProps): React.ReactElement;
export declare function GradeCard(props: GradeCardProps): React.ReactElement;
export declare function HomeworkCard(props: HomeworkCardProps): React.ReactElement;
export declare function NoticeCard(props: NoticeCardProps): React.ReactElement;
export declare function EventCard(props: EventCardProps): React.ReactElement;
export declare function BusTracker(props: BusTrackerProps): React.ReactElement;
export declare function BusRouteCard(props: BusRouteCardProps): React.ReactElement;
export declare function StudentCard(props: StudentCardProps): React.ReactElement;
export declare function LeaveRequestCard(props: LeaveRequestCardProps): React.ReactElement;
export declare function ChatBubble(props: ChatBubbleProps): React.ReactElement;
