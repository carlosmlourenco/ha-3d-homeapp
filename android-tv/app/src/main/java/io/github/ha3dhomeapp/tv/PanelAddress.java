package io.github.ha3dhomeapp.tv;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/** Checks and completes the address of the panel. */
final class PanelAddress {
    private PanelAddress() {}

    /** Returns the address with https and tv=1, or throws IllegalArgumentException when it is not a safe web address. */
    static String normalize(String input) {
        String text = input == null ? "" : input.trim();
        if (text.isEmpty()) throw new IllegalArgumentException("empty");
        if (!text.contains("://")) text = "https://" + text;
        URI u = parse(text);
        if (u == null || !"https".equalsIgnoreCase(u.getScheme()) || u.getHost() == null || u.getRawUserInfo() != null)
            throw new IllegalArgumentException("not a safe address");
        String query = u.getRawQuery();
        List<String> parts = new ArrayList<>();
        if (query != null) for (String part : query.split("&")) if (!part.isEmpty() && (part.equals("tv=1") ? !parts.contains(part) : !part.equals("tv") && !part.startsWith("tv="))) parts.add(part);
        if (!parts.contains("tv=1")) parts.add("tv=1");
        query = String.join("&", parts);
        String path = u.getRawPath() == null || u.getRawPath().isEmpty() ? "/" : u.getRawPath();
        return "https://" + u.getRawAuthority() + path + "?" + query + (u.getRawFragment() == null ? "" : "#" + u.getRawFragment());
    }

    /** True when both addresses have the same protocol, server and port. */
    static boolean sameSite(String panel, String target) {
        String a = site(panel), b = site(target);
        return a != null && a.equals(b);
    }

    private static String site(String address) {
        URI u = address == null ? null : parse(address);
        if (u == null || u.getScheme() == null || u.getHost() == null) return null;
        String scheme = u.getScheme().toLowerCase(Locale.ROOT);
        int port = u.getPort() != -1 ? u.getPort() : scheme.equals("https") ? 443 : 80;
        return scheme + "://" + u.getHost().toLowerCase(Locale.ROOT) + ":" + port;
    }

    private static URI parse(String text) {
        try { return new URI(text); } catch (URISyntaxException e) { return null; }
    }
}
