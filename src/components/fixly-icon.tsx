import type { ComponentProps } from 'react'

import avito from '../../assets/icons/avito.svg?no-inline'
import stats from '../../assets/icons/untitled-ui/bar-chart-square-02.svg?no-inline'
import bank from '../../assets/icons/untitled-ui/bank.svg?no-inline'
import company from '../../assets/icons/untitled-ui/building-06.svg?no-inline'
import calendar from '../../assets/icons/untitled-ui/calendar.svg?no-inline'
import chevronLeft from '../../assets/icons/untitled-ui/chevron-left.svg?no-inline'
import chevronRight from '../../assets/icons/untitled-ui/chevron-right.svg?no-inline'
import check from '../../assets/icons/untitled-ui/check-verified-01.svg?no-inline'
import clock from '../../assets/icons/untitled-ui/clock.svg?no-inline'
import eye from '../../assets/icons/untitled-ui/eye.svg?no-inline'
import eyeOff from '../../assets/icons/untitled-ui/eye-off.svg?no-inline'
import file from '../../assets/icons/untitled-ui/file-05.svg?no-inline'
import filter from '../../assets/icons/untitled-ui/filter-lines.svg?no-inline'
import branch from '../../assets/icons/untitled-ui/git-branch-01.svg?no-inline'
import help from '../../assets/icons/untitled-ui/help-circle.svg?no-inline'
import image from '../../assets/icons/untitled-ui/image-03.svg?no-inline'
import key from '../../assets/icons/untitled-ui/key-01.svg?no-inline'
import grid from '../../assets/icons/untitled-ui/layout-grid-01.svg?no-inline'
import logout from '../../assets/icons/untitled-ui/log-out-01.svg?no-inline'
import lock from '../../assets/icons/untitled-ui/lock.svg?no-inline'
import pin from '../../assets/icons/untitled-ui/marker-pin-01.svg?no-inline'
import chat from '../../assets/icons/untitled-ui/message-chat-circle.svg?no-inline'
import phone from '../../assets/icons/untitled-ui/phone-call-01.svg?no-inline'
import tag from '../../assets/icons/untitled-ui/tag-01.svg?no-inline'
import target from '../../assets/icons/untitled-ui/target.svg?no-inline'
import trash from '../../assets/icons/untitled-ui/trash-01.svg?no-inline'
import upload from '../../assets/icons/untitled-ui/upload-01.svg?no-inline'
import user from '../../assets/icons/untitled-ui/user-01.svg?no-inline'
import referrals from '../../assets/icons/untitled-ui/user-plus-01.svg?no-inline'
import users from '../../assets/icons/untitled-ui/users-01.svg?no-inline'
import wallet from '../../assets/icons/untitled-ui/wallet-02.svg?no-inline'
import zap from '../../assets/icons/untitled-ui/zap-fast.svg?no-inline'

const icons = { stats, check, clock, file, filter, help, image, grid, lock, pin, tag, target, trash, upload, wallet, branch, chat, users, phone, avito, referrals, zap, user, bank, company, key, logout, eye, eyeOff, calendar, chevronLeft, chevronRight }

export type IconName = keyof typeof icons
export type IconSize = 'badge' | 'inline' | 'large' | '32'

type IconProps = Omit<ComponentProps<'svg'>, 'name'> & { name: string; size?: IconSize }

function Icon({ name, size = 'inline', ...props }: IconProps) {
  return (
    <svg {...props} aria-hidden="true" focusable="false" data-fixly-icon={name} data-icon-size={size}
      viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" />
  )
}

export function FixlyIcon({ name, ...props }: Omit<IconProps, 'name' | 'children'> & { name: IconName }) {
  return <Icon {...props} name={name}><use href={`${icons[name]}#icon`} /></Icon>
}

const chevronPaths = { right: 'm9 18 6-6-6-6', left: 'm15 18-6-6 6-6', down: 'm6 9 6 6 6-6', up: 'm6 15 6-6 6 6' }

export function Chevron({ direction = 'right', ...props }: Omit<IconProps, 'name' | 'children'> & { direction?: keyof typeof chevronPaths }) {
  return <Icon {...props} name="chevron"><path d={chevronPaths[direction]} vectorEffect="non-scaling-stroke" /></Icon>
}

export function InfoIcon() {
  return <Icon name="info"><circle cx="12" cy="12" r="9" /><path d="M12 11v5m0-8h.01" /></Icon>
}

export function MenuIcon() {
  return <Icon name="menu" size="large"><path d="M4 7h16M4 12h16M4 17h16" /></Icon>
}

export function SidebarIcon({ collapsed }: { collapsed: boolean }) {
  return (
    <Icon name="sidebar" size="large" className={collapsed ? 'rotate-180' : undefined}>
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <path d="M9.5 3v18m6-11.5L13 12l2.5 2.5" />
    </Icon>
  )
}

export function ManagerChatIcon() {
  return <Icon name="manager-chat" size="large"><path d="M4 6.5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H9.5L4 20.5v-14Z" /></Icon>
}

export function HeaderWalletIcon() {
  return <Icon name="header-wallet" size="large"><rect x="3.5" y="5.5" width="17" height="14" rx="2.5" /><path d="M14 10.5h6.5v4H14a2 2 0 0 1 0-4Z" /></Icon>
}

export function ProfileIcon() {
  return <Icon name="profile" size="large"><circle cx="12" cy="8.5" r="3.8" /><path d="M4.5 20a7.5 7.5 0 0 1 15 0" /></Icon>
}

export function BellIcon() {
  return <Icon name="bell" size="large"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15l1.5-2ZM10 21.5h4" /></Icon>
}

export function HeartIcon() {
  return <Icon name="heart" size="large"><path d="M12 20.25 4.7 13a4.75 4.75 0 0 1 6.72-6.72l.58.58.58-.58A4.75 4.75 0 0 1 19.3 13L12 20.25Z" /></Icon>
}

export function CheckIcon({ className }: { className?: string }) {
  return <Icon name="checkmark" className={className}><path d="m5 12 4 4L19 6" /></Icon>
}

export function CloseIcon({ className }: { className?: string }) {
  return <Icon name="close" className={className}><path d="m6 6 12 12M18 6 6 18" /></Icon>
}

export function SearchIcon() {
  return <Icon name="search"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4 4" /></Icon>
}
