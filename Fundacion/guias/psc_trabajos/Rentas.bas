Attribute VB_Name = "Rentas"
' Calculadora de rentas - Trabajo 1 de Prevision (MUCAF 26/27)
' Mario Espinosa, Luiz Luzuriaga, Mario Torralba
'
' Valor de cada renta = suma de (1/m) * v^k * prob. de cobrar el pago k
' La probabilidad depende de la renta (ver el Select Case en ValorRenta)
' Fallecimientos uniformes dentro del año.

Option Explicit

Private Const OMEGA As Integer = 120   ' edad limite de las tablas
Private Const ANIO_BASE As Integer = 2012  ' las q son del 2012
Private Const MAX_FILAS As Long = 1500  ' tope de la hoja Flujos

' mismo orden que el desplegable
Private Const VITALICIA = 1, TEMPORAL = 2, CONJUNTA = 3, TEMPORAL_CONJUNTA = 4
Private Const ULTIMO_SUPERVIVIENTE = 5, TEMPORAL_ULTIMO = 6, REVERSIBLE = 7

' lo que se mete en la hoja
Private Type DatosRenta
    tipo As Integer          ' 1 a 7
    x As Double
    sexoX As String
    y As Double
    sexoY As String
    hayY As Boolean          ' hay datos de y
    n As Double              ' años
    hayN As Boolean
    m As Integer             ' pagos al año
    prepagable As Boolean
    iSub As Double           ' i_m
    cuantia As Double
    tabla As Integer         ' 1 a 4
    anio As Integer
    generacional As Boolean
End Type

' tabla cargada: columna 1 mujer, 2 hombre
Private qBase(0 To OMEGA, 1 To 2) As Double
Private lambda(0 To OMEGA, 1 To 2) As Double

' para la hoja Flujos
Private flujos() As Variant
Private nFlujos As Long

' === botones ===

' boton Calcular
Public Sub Calcular()
    Dim d As DatosRenta, hc As Worksheet, valor As Double

    On Error GoTo Fallo
    If Not LeerDatos(d) Then Exit Sub
    Application.ScreenUpdating = False
    CargarTabla d

    valor = ValorRenta(d, True)   ' True = guarda los pagos

    Set hc = ThisWorkbook.Worksheets("Calculadora")
    hc.Range("ResValor").Value = valor
    hc.Range("ResCuantia").Value = valor * d.cuantia
    hc.Range("ResInteres").Value = d.iSub
    hc.Range("ResPagos").Value = nFlujos
    hc.Range("ResDescripcion").Value = Descripcion(d)

    EscribirFlujos d
    RellenarSieteRentas d
    hc.Range("F14").ClearContents   ' quita el aviso
    Application.ScreenUpdating = True
    Exit Sub

Fallo:
    ' si algo falla a mitad, que la pantalla no se quede congelada
    Application.ScreenUpdating = True
    MsgBox "No se ha podido calcular: " & Err.Description, vbExclamation, "Error en el cálculo"
End Sub

' volver al ejemplo
Public Sub RestablecerEjemplo()
    With ThisWorkbook.Worksheets("Calculadora")
        .Range("RentaElegida").Value = Lista("ListaRentas").Cells(1).Value
        .Range("EdadX").Value = 65
        .Range("SexoX").Value = "Hombre"
        .Range("EdadY").Value = 62
        .Range("SexoY").Value = "Mujer"
        .Range("Duracion").Value = 20
        .Range("Frecuencia").Value = "Mensual"
        .Range("MomentoPago").Value = "Prepagable"
        .Range("Interes").Value = 0.04
        .Range("TipoInteres").Value = "Efectivo"
        .Range("Cuantia").Value = 12000
        .Range("Tabla").Value = Lista("ListaTablas").Cells(1).Value
        .Range("AnioTabla").Value = 2023
        .Range("UsoTabla").Value = "Año fijo"
    End With
    Calcular
End Sub

Public Sub VerFlujos()
    ThisWorkbook.Worksheets("Flujos").Activate
    ThisWorkbook.Worksheets("Flujos").Range("B8").Select
End Sub

Public Sub VolverCalculadora()
    ThisWorkbook.Worksheets("Calculadora").Activate
    ThisWorkbook.Worksheets("Calculadora").Range("RentaElegida").Select
End Sub

' === calculo ===

' VAE de 1 euro al año
Private Function ValorRenta(d As DatosRenta, Optional guardar As Boolean = False) As Double
    Dim lx() As Double, ly() As Double, dosVidas As Boolean
    Dim k As Long, kIni As Long, kFin As Long, edadMin As Double
    Dim t As Double, px As Double, py As Double, prob As Double, v As Double, suma As Double

    dosVidas = (d.tipo >= CONJUNTA)
    lx = Supervivientes(d, d.x, d.sexoX)
    If dosVidas Then ly = Supervivientes(d, d.y, d.sexoY)

    ' prepagable empieza en k=0, pospagable en k=1
    If d.prepagable Then kIni = 0 Else kIni = 1

    If EsTemporal(d.tipo) Then
        kFin = kIni + CLng(d.n * d.m) - 1   ' n*m pagos
    Else
        edadMin = d.x   ' vitalicia: hasta que
        If dosVidas And d.y < d.x Then edadMin = d.y   ' no quede nadie
        kFin = Int((OMEGA + 1 - edadMin) * d.m + 0.000001)
    End If

    nFlujos = 0
    If kFin < kIni Then Exit Function
    If guardar Then ReDim flujos(1 To kFin - kIni + 1, 1 To 10)

    For k = kIni To kFin
        t = k / d.m
        px = ProbVivir(lx, d.x, t)
        If dosVidas Then py = ProbVivir(ly, d.y, t)

        Select Case d.tipo
            Case VITALICIA, TEMPORAL:                   prob = px
            Case CONJUNTA, TEMPORAL_CONJUNTA:           prob = px * py
            Case ULTIMO_SUPERVIVIENTE, TEMPORAL_ULTIMO: prob = px + py - px * py
            Case REVERSIBLE:                            prob = (1 - px) * py
        End Select

        v = (1 + d.iSub) ^ (-k)
        suma = suma + (1 / d.m) * v * prob

        nFlujos = nFlujos + 1
        If guardar Then
            flujos(nFlujos, 1) = k
            flujos(nFlujos, 2) = t
            flujos(nFlujos, 3) = d.x + t
            flujos(nFlujos, 4) = px
            If dosVidas Then
                flujos(nFlujos, 5) = d.y + t
                flujos(nFlujos, 6) = py
            End If
            flujos(nFlujos, 7) = prob
            flujos(nFlujos, 8) = v
            flujos(nFlujos, 9) = d.cuantia / d.m
            flujos(nFlujos, 10) = d.cuantia / d.m * prob * v
        End If
    Next k

    ValorRenta = suma
End Function

' l(x) a partir de la edad entera (arranca en 1, total luego se divide)
' en generacional cada edad usa su año
Private Function Supervivientes(d As DatosRenta, edad As Double, sexo As String) As Double()
    Dim l() As Double, a As Integer, a0 As Integer, anio As Integer

    a0 = Int(edad)
    ReDim l(a0 To OMEGA + 1)
    l(a0) = 1
    For a = a0 To OMEGA
        anio = d.anio
        If d.generacional Then anio = d.anio + (a - a0)
        l(a + 1) = l(a) * (1 - TasaMortalidad(a, sexo, anio))
    Next a
    Supervivientes = l
End Function

' q del año T con la lambda de mejora (resolucion DGSFP)
Private Function TasaMortalidad(edad As Integer, sexo As String, anio As Integer) As Double
    Dim s As Integer
    If sexo = "Mujer" Then s = 1 Else s = 2
    TasaMortalidad = qBase(edad, s) * Exp(-lambda(edad, s) * (anio - ANIO_BASE))
    If TasaMortalidad > 1 Then TasaMortalidad = 1
End Function

' tpx
Private Function ProbVivir(l() As Double, edad As Double, t As Double) As Double
    ProbVivir = LEdad(l, edad + t) / LEdad(l, edad)
End Function

' edades con decimales: interpolacion lineal (uniforme)
Private Function LEdad(l() As Double, edad As Double) As Double
    Dim a As Integer, f As Double
    If edad >= OMEGA + 1 Then Exit Function   ' fuera de tabla
    a = Int(edad)
    f = edad - a
    LEdad = l(a) - f * (l(a) - l(a + 1))
End Function

' carga la tabla elegida, ojo que las q van en por mil
Private Sub CargarTabla(d As DatosRenta)
    Dim datos As Variant, edad As Integer, col As Integer

    datos = ThisWorkbook.Worksheets("Tablas PER2020").Range("TablasPER").Value
    col = 2 + 4 * (d.tabla - 1)
    For edad = 0 To OMEGA
        qBase(edad, 1) = datos(edad + 1, col) / 1000
        lambda(edad, 1) = datos(edad + 1, col + 1)
        qBase(edad, 2) = datos(edad + 1, col + 2) / 1000
        lambda(edad, 2) = datos(edad + 1, col + 3)
    Next edad
End Sub

Private Function EsTemporal(tipo As Integer) As Boolean
    EsTemporal = (tipo = TEMPORAL Or tipo = TEMPORAL_CONJUNTA Or tipo = TEMPORAL_ULTIMO)
End Function

' === leer los datos ===

' si algo esta mal avisa y devuelve False
Private Function LeerDatos(d As DatosRenta) As Boolean
    Dim hc As Worksheet, pos As Variant, i As Double, anio As Double
    Set hc = ThisWorkbook.Worksheets("Calculadora")

    pos = Application.Match(hc.Range("RentaElegida").Value, Lista("ListaRentas"), 0)
    If IsError(pos) Then Aviso "Elige en la lista la renta que quieres calcular.", "RentaElegida": Exit Function
    d.tipo = pos

    If Not LeerNumero("EdadX", 0, OMEGA, d.x) Then Aviso "La edad de x debe estar entre 0 y 120 años.", "EdadX": Exit Function
    d.sexoX = hc.Range("SexoX").Value
    If d.sexoX <> "Hombre" And d.sexoX <> "Mujer" Then Aviso "Indica el sexo de x.", "SexoX": Exit Function

    ' y solo hace falta en las de dos cabezas
    d.sexoY = hc.Range("SexoY").Value
    d.hayY = LeerNumero("EdadY", 0, OMEGA, d.y) And (d.sexoY = "Hombre" Or d.sexoY = "Mujer")
    If d.tipo >= CONJUNTA And Not d.hayY Then Aviso "Es una renta de dos vidas: indica la edad (0 a 120) y el sexo de y.", "EdadY": Exit Function

    Select Case hc.Range("Frecuencia").Value
        Case "Anual":      d.m = 1
        Case "Semestral":  d.m = 2
        Case "Trimestral": d.m = 4
        Case "Mensual":    d.m = 12
        Case Else: Aviso "Elige la frecuencia de los pagos.", "Frecuencia": Exit Function
    End Select

    ' n solo en las temporales (n*m tiene que ser entero)
    d.hayN = LeerNumero("Duracion", 0.0001, 200, d.n)
    If d.hayN Then d.hayN = (Abs(d.n * d.m - Round(d.n * d.m)) < 0.000001)
    If EsTemporal(d.tipo) And Not d.hayN Then Aviso "La duración n debe ser positiva y dar un número entero de pagos " & _
        "(con pagos trimestrales vale n = 10,25; n = 10,1 no).", "Duracion": Exit Function

    ' que quepan en la hoja Flujos
    If EsTemporal(d.tipo) And d.n * d.m + 1 > MAX_FILAS Then
        Aviso "Con n = " & d.n & " años y " & d.m & " pagos al año hay " & Format(d.n * d.m + 1, "#,##0") & _
            " pagos, y la hoja Flujos solo recoge " & Format(MAX_FILAS, "#,##0") & ". Reduce la duración o la frecuencia.", "Duracion"
        Exit Function
    End If

    d.prepagable = (hc.Range("MomentoPago").Value = "Prepagable")

    ' interes del subperiodo
    If Not LeerNumero("Interes", -0.5, 1, i) Then Aviso "Escribe el tipo de interés anual (por ejemplo, 4 %).", "Interes": Exit Function
    If hc.Range("TipoInteres").Value = "Nominal" Then
        d.iSub = i / d.m   ' nominal
    Else
        d.iSub = (1 + i) ^ (1 / d.m) - 1   ' efectivo
    End If

    If Not LeerNumero("Cuantia", 0, 1E+15, d.cuantia) Then Aviso "Escribe la cuantía anual de la renta.", "Cuantia": Exit Function

    pos = Application.Match(hc.Range("Tabla").Value, Lista("ListaTablas"), 0)
    If IsError(pos) Then Aviso "Elige la tabla de mortalidad.", "Tabla": Exit Function
    d.tabla = pos
    If Not LeerNumero("AnioTabla", 2000, 2100, anio) Then Aviso "El año de la tabla debe estar entre 2000 y 2100.", "AnioTabla": Exit Function
    d.anio = Int(anio)
    d.generacional = (hc.Range("UsoTabla").Value = "Generacional")

    LeerDatos = True
End Function

' numero entre minimo y maximo
Private Function LeerNumero(nombre As String, minimo As Double, maximo As Double, valor As Double) As Boolean
    Dim c As Range
    Set c = ThisWorkbook.Worksheets("Calculadora").Range(nombre)
    If IsEmpty(c.Value) Or Not IsNumeric(c.Value) Then Exit Function
    If CDbl(c.Value) < minimo Or CDbl(c.Value) > maximo Then Exit Function
    valor = CDbl(c.Value)
    LeerNumero = True
End Function

Private Function Lista(nombre As String) As Range
    Set Lista = ThisWorkbook.Names(nombre).RefersToRange
End Function

Private Sub Aviso(mensaje As String, celda As String)
    MsgBox mensaje, vbExclamation, "Revisa los datos"
    ThisWorkbook.Worksheets("Calculadora").Activate
    ThisWorkbook.Worksheets("Calculadora").Range(celda).Select
End Sub

' === escribir en las hojas ===

' un pago por fila
Private Sub EscribirFlujos(d As DatosRenta)
    Dim hf As Worksheet
    Set hf = ThisWorkbook.Worksheets("Flujos")

    With hf.Range("FlujosInicio").Resize(MAX_FILAS, 10)
        .ClearContents
        .Borders.LineStyle = xlNone
    End With
    hf.Range("FlujosDescripcion").Value = Descripcion(d)
    If nFlujos = 0 Then Exit Sub
    If nFlujos > MAX_FILAS Then Exit Sub   ' por si acaso

    With hf.Range("FlujosInicio").Resize(nFlujos, 10)
        .Value = flujos
        .Borders.LineStyle = xlContinuous
        .Borders.Color = RGB(217, 217, 217)
    End With
End Sub

' tabla de las 7 rentas + comprobaciones
Private Sub RellenarSieteRentas(d As DatosRenta)
    Dim hc As Worksheet, e As DatosRenta, r As Integer
    Dim pre(1 To 7) As Double, pos(1 To 7) As Double, ay As Double

    Set hc = ThisWorkbook.Worksheets("Calculadora")
    e = d
    For r = 1 To 7
        e.tipo = r
        If (r >= CONJUNTA And Not d.hayY) Or (EsTemporal(r) And Not d.hayN) Then
            hc.Range("SietePre").Cells(r).Value = "-"   ' faltan datos
            hc.Range("SietePos").Cells(r).Value = "-"
            hc.Range("SieteCuantia").Cells(r).Value = "-"
        Else
            e.prepagable = True:  pre(r) = ValorRenta(e)
            e.prepagable = False: pos(r) = ValorRenta(e)
            hc.Range("SietePre").Cells(r).Value = pre(r)
            hc.Range("SietePos").Cells(r).Value = pos(r)
            hc.Range("SieteCuantia").Cells(r).Value = IIf(d.prepagable, pre(r), pos(r)) * d.cuantia
        End If
    Next r

    ' comprobaciones con las formulas de clase
    If d.hayY Then
        e = d
        e.tipo = VITALICIA: e.prepagable = True
        e.x = d.y: e.sexoX = d.sexoY   ' vitalicia de y
        ay = ValorRenta(e)
        Comprobar 1, pre(ULTIMO_SUPERVIVIENTE) - (pre(VITALICIA) + ay - pre(CONJUNTA)), 0
        Comprobar 2, pre(REVERSIBLE) - (ay - pre(CONJUNTA)), 0
    Else
        hc.Range("CompValor").Cells(1).Resize(2).Value = "-"
        hc.Range("CompEstado").Cells(1).Resize(2).Value = "-"
    End If
    Comprobar 3, pre(VITALICIA) - pos(VITALICIA), 1 / d.m
    ComprobarFraccionada d, pre(VITALICIA)
End Sub

' renta fraccionada = alfa(m) * renta anual - beta(m)
' solo vale con x entera (uniforme dentro del año) y con i distinto de 0
Private Sub ComprobarFraccionada(d As DatosRenta, aFrac As Double)
    Dim e As DatosRenta, aAnual As Double
    Dim iAnual As Double, dAnual As Double, iFrac As Double, dFrac As Double
    Dim alfa As Double, beta As Double

    If d.x <> Int(d.x) Or d.iSub = 0 Then
        With ThisWorkbook.Worksheets("Calculadora")
            .Range("CompValor").Cells(4).Value = "-"
            .Range("CompEstado").Cells(4).Value = "-"
        End With
        Exit Sub
    End If

    e = d
    e.tipo = VITALICIA: e.prepagable = True
    e.m = 1
    e.iSub = (1 + d.iSub) ^ d.m - 1      ' interes efectivo anual
    aAnual = ValorRenta(e)

    iAnual = e.iSub
    dAnual = iAnual / (1 + iAnual)
    iFrac = d.m * d.iSub                 ' i(m)
    dFrac = d.m * d.iSub / (1 + d.iSub)  ' d(m)
    alfa = iAnual * dAnual / (iFrac * dFrac)
    beta = (iAnual - iFrac) / (iFrac * dFrac)

    Comprobar 4, aFrac - (alfa * aAnual - beta), 0
End Sub

Private Sub Comprobar(fila As Integer, valor As Double, esperado As Double)
    With ThisWorkbook.Worksheets("Calculadora")
        .Range("CompValor").Cells(fila).Value = valor
        If Abs(valor - esperado) < 0.000000001 Then
            .Range("CompEstado").Cells(fila).Value = "Correcto"
        Else
            .Range("CompEstado").Cells(fila).Value = "Revisar"
        End If
    End With
End Sub

' texto resumen
Private Function Descripcion(d As DatosRenta) As String
    Dim s As String
    s = Lista("ListaRentas").Cells(d.tipo).Value & ", " & IIf(d.prepagable, "prepagable", "pospagable") & _
        ", con " & d.m & " pago" & IIf(d.m = 1, "", "s") & " al año de 1/" & d.m & ". " & _
        "x: " & Num(d.x) & " años (" & LCase(d.sexoX) & ")"
    If d.tipo >= CONJUNTA Then s = s & "; y: " & Num(d.y) & " años (" & LCase(d.sexoY) & ")"
    If EsTemporal(d.tipo) Then s = s & "; n = " & Num(d.n) & " años"
    s = s & ". Interés de cada subperiodo i_m = " & Format(d.iSub, "0.0000%") & ". " & _
        Lista("ListaTablas").Cells(d.tabla).Value & ", año " & d.anio & _
        IIf(d.generacional, " (generacional)", " (fijo)") & "."
    Descripcion = s
End Function

Private Function Num(v As Double) As String
    If v = Int(v) Then Num = CStr(v) Else Num = Format(v, "0.00")
End Function
