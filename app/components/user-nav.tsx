import {
  CircleGaugeIcon,
  HomeIcon,
  LogOutIcon,
  UserCogIcon,
} from "lucide-react";
import { useNavigate, useSubmit } from "react-router";
import { Avatar, AvatarFallback, AvatarImage } from "~/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { useAuthUser } from "~/hooks/use-auth-user";
import { isValidUserRole } from "~/lib/constants/roles";
import { useScrollToTopOnOpen } from "~/lib/hooks/use-scroll-to-top-on-open";
import { useTranslations } from "~/lib/i18n/context";
import { getAvatarUrl } from "~/lib/utils";
import { Button } from "./ui/button";

export function UserNav() {
  const { userNav: t } = useTranslations();
  const common = useTranslations().common;
  const { user } = useAuthUser();
  const navigate = useNavigate();
  const submit = useSubmit();
  const scrollToTopOnOpen = useScrollToTopOnOpen();
  const { avatarUrl, placeholderUrl } = getAvatarUrl(user.image, user.name);
  const initials = user?.name?.slice(0, 2);
  const alt = user?.name ?? t.avatarAlt;
  const avatar = avatarUrl || placeholderUrl;
  const roleLabel = isValidUserRole(user.role)
    ? common.roles[user.role as keyof typeof common.roles]
    : undefined;

  return (
    <DropdownMenu onOpenChange={scrollToTopOnOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-8 rounded-full"
          aria-label={t.avatarAlt}
        >
          <Avatar className="size-8">
            <AvatarImage src={avatar} alt={alt} />
            <AvatarFallback className="font-bold text-xs uppercase">
              {initials}
            </AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" forceMount>
        <DropdownMenuLabel className="p-0 font-normal">
          <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
            <Avatar className="h-8 w-8 rounded-lg">
              <AvatarImage src={avatar} alt={alt} />
              <AvatarFallback className="rounded-lg">{initials}</AvatarFallback>
            </Avatar>
            <div className="grid flex-1 text-left text-sm leading-tight">
              <span className="truncate font-semibold">{user.name}</span>
              <span className="truncate text-muted-foreground text-xs">
                {user.email}
              </span>
              {roleLabel ? (
                <span className="truncate text-[10px] text-muted-foreground uppercase tracking-wide">
                  {roleLabel}
                </span>
              ) : null}
            </div>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => {
            navigate("/");
          }}
        >
          <HomeIcon />
          {t.homePage}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => {
            navigate("/settings/account");
          }}
        >
          <UserCogIcon />
          {t.accountSettings}
        </DropdownMenuItem>
        {user.role === "admin" && (
          <DropdownMenuItem
            onClick={() => {
              navigate("/admin");
            }}
          >
            <CircleGaugeIcon />
            {t.adminPanel}
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => {
            setTimeout(() => {
              submit(null, { method: "POST", action: "/auth/sign-out" });
            }, 100);
          }}
        >
          <LogOutIcon />
          {t.logout}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
