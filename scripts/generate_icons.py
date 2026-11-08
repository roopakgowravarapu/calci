import os
import math
from PIL import Image, ImageDraw, ImageFont

def create_base_icon(size=512, is_round=False, is_foreground=False):
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    scale = size / 512.0

    if not is_foreground:
        # Background
        bg_color = (23, 32, 51, 255) # #172033
        if is_round:
            draw.ellipse([0, 0, size - 1, size - 1], fill=bg_color)
            # Subtle outer ring
            draw.ellipse([int(12 * scale), int(12 * scale), size - 1 - int(12 * scale), size - 1 - int(12 * scale)], 
                         outline=(35, 48, 76, 255), width=max(1, int(4 * scale)))
        else:
            radius = int(108 * scale)
            draw.rounded_rectangle([0, 0, size - 1, size - 1], radius=radius, fill=bg_color)
            # Subtle outer ring
            inset = int(18 * scale)
            draw.rounded_rectangle([inset, inset, size - 1 - inset, size - 1 - inset], 
                                   radius=int(90 * scale), outline=(35, 48, 76, 255), width=max(1, int(4 * scale)))

    # For foreground, we scale the icon so it fits nicely inside Android's 72dp center circle
    fg_scale = 0.72 if is_foreground else 1.0
    center_x = size / 2
    center_y = size / 2

    # Cash Note
    note_w = int(320 * scale * fg_scale)
    note_h = int(196 * scale * fg_scale)
    note_x0 = int(center_x - note_w / 2)
    note_y0 = int(center_y - note_h / 2 - 20 * scale * fg_scale)
    note_x1 = note_x0 + note_w
    note_y1 = note_y0 + note_h
    note_r = int(22 * scale * fg_scale)

    teal_color = (8, 127, 140, 255) # #087F8C
    draw.rounded_rectangle([note_x0, note_y0, note_x1, note_y1], radius=note_r, fill=teal_color)

    # Note inner border
    ib_inset = int(12 * scale * fg_scale)
    mint_color = (221, 245, 237, 220) # #DDF5ED
    draw.rounded_rectangle([note_x0 + ib_inset, note_y0 + ib_inset, note_x1 - ib_inset, note_y1 - ib_inset], 
                           radius=int(14 * scale * fg_scale), outline=mint_color, width=max(1, int(3 * scale * fg_scale)))

    # Central emblem circle
    emblem_r = int(48 * scale * fg_scale)
    emblem_cx = int(center_x)
    emblem_cy = int((note_y0 + note_y1) / 2)

    navy_dark = (23, 32, 51, 255)
    draw.ellipse([emblem_cx - emblem_r, emblem_cy - emblem_r, emblem_cx + emblem_r, emblem_cy + emblem_r], fill=navy_dark)
    draw.ellipse([emblem_cx - emblem_r + int(3*scale*fg_scale), emblem_cy - emblem_r + int(3*scale*fg_scale), 
                  emblem_cx + emblem_r - int(3*scale*fg_scale), emblem_cy + emblem_r - int(3*scale*fg_scale)], 
                 outline=mint_color, width=max(1, int(2 * scale * fg_scale)))

    # Draw Indian Rupee Symbol inside circle
    # Using font or manual geometry for the ₹ symbol to ensure 100% crisp rendering across all platforms
    r_font_size = int(52 * scale * fg_scale)
    font_loaded = False
    for font_path in [
        "C:/Windows/Fonts/seguisym.ttf",
        "C:/Windows/Fonts/arial.ttf",
        "C:/Windows/Fonts/calibri.ttf"
    ]:
        if os.path.exists(font_path):
            try:
                font = ImageFont.truetype(font_path, r_font_size)
                # Test character
                bbox = draw.textbbox((0, 0), "₹", font=font)
                tw = bbox[2] - bbox[0]
                th = bbox[3] - bbox[1]
                tx = emblem_cx - tw / 2
                ty = emblem_cy - th / 2 - bbox[1]
                draw.text((tx, ty), "₹", fill=(250, 250, 247, 255), font=font)
                font_loaded = True
                break
            except Exception:
                continue

    if not font_loaded:
        # Vector draw of Rupee symbol
        # Top bar
        bw = int(32 * scale * fg_scale)
        bh = max(1, int(5 * scale * fg_scale))
        bx = emblem_cx - bw // 2
        by = emblem_cy - int(20 * scale * fg_scale)
        draw.rectangle([bx, by, bx + bw, by + bh], fill=(250, 250, 247, 255))
        # Second bar
        draw.rectangle([bx, by + int(10 * scale * fg_scale), bx + int(24 * scale * fg_scale), by + int(10 * scale * fg_scale) + bh], fill=(250, 250, 247, 255))
        # Stem and curve
        draw.arc([bx, by + int(5 * scale * fg_scale), bx + int(24 * scale * fg_scale), by + int(24 * scale * fg_scale)], -90, 90, fill=(250, 250, 247, 255), width=bh)
        draw.line([emblem_cx - int(2*scale*fg_scale), emblem_cy + int(10*scale*fg_scale), emblem_cx + int(14*scale*fg_scale), emblem_cy + int(26*scale*fg_scale)], fill=(250, 250, 247, 255), width=bh)

    # 4 Corner note dots
    dot_r = max(2, int(8 * scale * fg_scale))
    cd_offset = int(34 * scale * fg_scale)
    for dx, dy in [(note_x0 + cd_offset, note_y0 + cd_offset),
                   (note_x1 - cd_offset, note_y0 + cd_offset),
                   (note_x0 + cd_offset, note_y1 - cd_offset),
                   (note_x1 - cd_offset, note_y1 - cd_offset)]:
        draw.ellipse([dx - dot_r, dy - dot_r, dx + dot_r, dy + dot_r], fill=(221, 245, 237, 180))

    # Bottom Calculation Bars (Green & Teal & Mint)
    bar_y = int(note_y1 + 24 * scale * fg_scale)
    bar_h = max(3, int(14 * scale * fg_scale))
    bar_r = bar_h // 2
    
    # 3 bars
    w1 = int(50 * scale * fg_scale)
    w2 = int(90 * scale * fg_scale)
    w3 = int(50 * scale * fg_scale)
    gap = int(12 * scale * fg_scale)
    total_bars_w = w1 + w2 + w3 + gap * 2
    bx0 = int(center_x - total_bars_w / 2)

    # Bar 1: Green (#16865C)
    draw.rounded_rectangle([bx0, bar_y, bx0 + w1, bar_y + bar_h], radius=bar_r, fill=(22, 134, 92, 255))
    # Bar 2: Teal (#087F8C)
    bx1 = bx0 + w1 + gap
    draw.rounded_rectangle([bx1, bar_y, bx1 + w2, bar_y + bar_h], radius=bar_r, fill=(8, 127, 140, 255))
    # Bar 3: Mint (#DDF5ED)
    bx2 = bx1 + w2 + gap
    draw.rounded_rectangle([bx2, bar_y, bx2 + w3, bar_y + bar_h], radius=bar_r, fill=(221, 245, 237, 240))

    return img

def main():
    base_dir = r"c:\Users\roopa\Downloads\Calci"
    res_dir = os.path.join(base_dir, "android", "app", "src", "main", "res")
    public_dir = os.path.join(base_dir, "public")

    # Mipmap specifications
    mipmaps = {
        "mipmap-mdpi": (48, 108),
        "mipmap-hdpi": (72, 162),
        "mipmap-xhdpi": (96, 216),
        "mipmap-xxhdpi": (144, 324),
        "mipmap-xxxhdpi": (192, 432),
    }

    print("Generating Android mipmap icons...")
    master_512 = create_base_icon(512, is_round=False)
    master_round_512 = create_base_icon(512, is_round=True)
    master_fg_512 = create_base_icon(512, is_foreground=True)

    for folder, (std_size, fg_size) in mipmaps.items():
        folder_path = os.path.join(res_dir, folder)
        os.makedirs(folder_path, exist_ok=True)

        # Standard icon
        std_img = master_512.resize((std_size, std_size), Image.Resampling.LANCZOS)
        std_img.save(os.path.join(folder_path, "ic_launcher.png"), "PNG")

        # Round icon
        round_img = master_round_512.resize((std_size, std_size), Image.Resampling.LANCZOS)
        round_img.save(os.path.join(folder_path, "ic_launcher_round.png"), "PNG")

        # Foreground adaptive icon
        fg_img = master_fg_512.resize((fg_size, fg_size), Image.Resampling.LANCZOS)
        fg_img.save(os.path.join(folder_path, "ic_launcher_foreground.png"), "PNG")
        print(f"  ✓ {folder}: {std_size}x{std_size} & FG {fg_size}x{fg_size}")

    print("Generating Web icons & Favicons...")
    # 512x512 web icon
    master_512.save(os.path.join(public_dir, "icon-512.png"), "PNG")
    # 192x192 web icon
    icon_192 = master_512.resize((192, 192), Image.Resampling.LANCZOS)
    icon_192.save(os.path.join(public_dir, "icon-192.png"), "PNG")
    # Favicon ICO
    icon_32 = master_512.resize((32, 32), Image.Resampling.LANCZOS)
    icon_16 = master_512.resize((16, 16), Image.Resampling.LANCZOS)
    icon_48 = master_512.resize((48, 48), Image.Resampling.LANCZOS)
    icon_32.save(os.path.join(public_dir, "favicon.ico"), format="ICO", sizes=[(16, 16), (32, 32), (48, 48)])
    
    # Copy SVG as favicon.svg
    with open(os.path.join(public_dir, "icon.svg"), "r", encoding="utf-8") as f_in:
        svg_content = f_in.read()
    with open(os.path.join(public_dir, "favicon.svg"), "w", encoding="utf-8") as f_out:
        f_out.write(svg_content)

    print("Generating Splash Screen...")
    # Splash screen 480x800
    splash = Image.new("RGBA", (480, 800), (23, 32, 51, 255))
    splash_logo = master_512.resize((240, 240), Image.Resampling.LANCZOS)
    splash.paste(splash_logo, ((480 - 240) // 2, (800 - 240) // 2), splash_logo)
    
    drawable_dir = os.path.join(res_dir, "drawable")
    splash.save(os.path.join(drawable_dir, "splash.png"), "PNG")
    print("  ✓ Splash screen generated.")

    print("All icons successfully generated!")

if __name__ == "__main__":
    main()

