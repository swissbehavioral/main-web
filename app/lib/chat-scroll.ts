export function isNearChatBottom(scrollTop: number, clientHeight: number, scrollHeight: number) {
  return scrollHeight - scrollTop - clientHeight <= 64;
}
export function hasUnseenChatMessage(previous: string | undefined, current: string | undefined, following: boolean) {
  return !!previous && !!current && previous !== current && !following;
}
