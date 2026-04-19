<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>{{ $headline }}</title>
</head>
<body style="margin:0;background:#09090b;font-family:Arial,sans-serif;color:#f5f5f5;">
    <div style="max-width:640px;margin:0 auto;padding:32px 24px;">
        <div style="background:linear-gradient(135deg,#111827,#0f172a);border:1px solid rgba(255,255,255,.12);border-radius:24px;padding:32px;">
            <div style="font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:#60a5fa;margin-bottom:16px;">Gym Membership Management System</div>
            <h1 style="margin:0 0 12px;font-size:30px;color:#ffffff;">{{ $headline }}</h1>
            <p style="margin:0 0 24px;color:#d4d4d8;line-height:1.6;">{{ $subheading }}</p>
            @if (! empty($details))
                <table style="width:100%;border-collapse:collapse;background:rgba(255,255,255,.04);border-radius:16px;overflow:hidden;">
                    @foreach ($details as $label => $value)
                        <tr>
                            <td style="padding:12px 14px;border-bottom:1px solid rgba(255,255,255,.08);color:#93c5fd;width:35%;">{{ $label }}</td>
                            <td style="padding:12px 14px;border-bottom:1px solid rgba(255,255,255,.08);color:#ffffff;">{{ $value }}</td>
                        </tr>
                    @endforeach
                </table>
            @endif
        </div>
    </div>
</body>
</html>
