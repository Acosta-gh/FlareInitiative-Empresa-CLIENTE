export const DEFAULT_NEWSLETTER_TEMPLATE = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
</head>

<body style="font-family: Arial, sans-serif; background:#f8f7f5; color:#181818; padding:20px;">

<div style="max-width:600px;margin:auto;background:white;padding:30px;">

    <h1 style="color:#181818;">
        {{title}}
    </h1>

    <p style="color:#555;">
        A new event has been published.
    </p>

    <hr>

    <p>
        <strong>Date:</strong><br>
        {{date}}
    </p>

    <br>

    <a 
      href="https://flareinitiative.org/calendar"
      style="
        background:#415b8a;
        color:white;
        padding:12px 20px;
        text-decoration:none;
        display:inline-block;
      ">
      View Calendar
    </a>

</div>

<div style="text-align:center;margin-top:20px;color:#888;font-size:12px;">
    The Flare Initiative
</div>

</body>
</html>
`;
