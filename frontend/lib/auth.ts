import type { NextAuthOptions } from "next-auth";
import DiscordProvider from "next-auth/providers/discord";

export const authOptions: NextAuthOptions = {
  providers: [
    DiscordProvider({
      clientId: process.env.DISCORD_CLIENT_ID ?? "",
      clientSecret: process.env.DISCORD_CLIENT_SECRET ?? ""
    })
  ],
  session: {
    strategy: "jwt"
  },
  callbacks: {
    async jwt({ token, profile }) {
      if (profile) {
        const discordProfile = profile as { id?: string; username?: string; avatar?: string };
        token.discord_user_id = discordProfile.id;
        token.discord_username = discordProfile.username;
        if (discordProfile.id && discordProfile.avatar) {
          token.discord_avatar_url = `https://cdn.discordapp.com/avatars/${discordProfile.id}/${discordProfile.avatar}.png`;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.discord_user_id as string;
        session.user.name = token.discord_username as string;
        session.user.image = token.discord_avatar_url as string | undefined;
      }
      return session;
    }
  }
};
