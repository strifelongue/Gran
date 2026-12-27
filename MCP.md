# Gran MCP · OBJ

Для подключения нужен Node.js 20 или новее. Сервер работает по [stdio](https://modelcontextprotocol.io/specification/2025-06-18/basic/transports). Он не запускает графический редактор и не открывает сетевой порт. В папке программы находится app/gran-mcp.cjs. При сборке в него включается тот же алгоритм разнесения деталей, который работает в редакторе.

Укажите в MCP-клиенте путь к серверу и отдельной рабочей папке с копиями OBJ. Для проверки скопируйте туда examples/K-01.obj. Пример для портативной установки в C:/Gran

```json
{
  "mcpServers": {
    "gran": {
      "command": "node",
      "args": ["C:/Gran/app/gran-mcp.cjs", "C:/Models"]
    }
  }
}
```

- **gran_inspect** принимает file и возвращает имена тел, границы в исходных единицах и число треугольников.
- **gran_explode** принимает file, output и необязательные параметры up (X, Y или Z), yaw и alt в градусах, spacing от 0,2 до 4. Создаёт отдельный OBJ с разнесёнными деталями. Открывайте его в Грани с тем же ракурсом. Пример запроса — «Проверь K-01.obj и разнеси детали в K-01-exploded.obj при up Y, yaw 30, alt 25, spacing 1».

Только имена OBJ в выбранном каталоге. Существующие файлы не перезаписываются. Работайте с доверенными полигональными моделями. Объекты и группы OBJ считаются отдельными телами. Выходная сетка триангулирована веером, рассчитана на треугольники и выпуклые полигоны. Материалы, UV, нормали, размеры и аннотации в результат не входят. MCP-клиент получает сведения о деталях и может передавать их своей модели.

## English

Use Node.js 20 or newer. Point the first argument at the bundled server and the second at a dedicated folder of trusted OBJ files. Copy examples/K-01.obj there to try the configuration above. The server communicates over standard input and output. It does not control a running editor.

Ask your client to inspect K-01.obj with **gran_inspect**, then run **gran_explode** with output K-01-exploded.obj, up Y, yaw 30, alt 25 and spacing 1. Open the new mesh at the same angle in Gran. Existing files are never overwritten. Object and group boundaries define bodies. Use triangles or convex polygons. Export preserves geometry as triangles without materials, UVs, normals or annotations. The client receives part information and may send it to its AI provider.