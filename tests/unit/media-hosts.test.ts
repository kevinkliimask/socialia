import { describe, expect, test } from "bun:test";
import {
  isInstagramMediaHost,
  isPublicAddress,
  mediaDestination,
} from "@/lib/instagram/media-hosts";

describe("Instagram media host restrictions", () => {
  test("allows Instagram/Meta CDN suffixes without accepting lookalikes", () => {
    expect(isInstagramMediaHost("scontent.cdninstagram.com")).toBe(true);
    expect(isInstagramMediaHost("instagram.fhen1-1.fna.fbcdn.net")).toBe(true);
    expect(isInstagramMediaHost("evilcdninstagram.com")).toBe(false);
    expect(isInstagramMediaHost("cdninstagram.com.example.org")).toBe(false);
  });

  test("rechecks the destination when resolving redirects", () => {
    const origin = mediaDestination(
      "https://cdninstagram.com/media/avatar.jpg",
    );
    expect(mediaDestination("small.jpg", origin).href).toBe(
      "https://cdninstagram.com/media/small.jpg",
    );
    expect(
      mediaDestination("https://photos.fbcdn.net/avatar.jpg", origin).hostname,
    ).toBe("photos.fbcdn.net");
    expect(() =>
      mediaDestination("https://unlisted.example/avatar.jpg", origin),
    ).toThrow();
    expect(() =>
      mediaDestination("http://cdninstagram.com/avatar.jpg", origin),
    ).toThrow();
  });

  test("accepts public unicast addresses and excludes non-public network ranges", () => {
    expect(isPublicAddress("1.1.1.1")).toBe(true);
    expect(isPublicAddress("2606:4700:4700::1111")).toBe(true);
    expect(isPublicAddress("192.168.1.1")).toBe(false);
    expect(isPublicAddress("fe80::1")).toBe(false);
  });
});
