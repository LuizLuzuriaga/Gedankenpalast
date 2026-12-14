' hoja Calculadora: avisa si se toca un dato y no se ha vuelto a calcular
' (pegar en el modulo de la hoja, no en Rentas)
Option Explicit

Private Sub Worksheet_Change(ByVal Target As Range)
    If Intersect(Target, Me.Range("C7:C20")) Is Nothing Then Exit Sub
    With Me.Range("F14")
        .Value = "Has cambiado datos, dale a Calcular"
        .Font.Bold = True
        .Font.Color = RGB(192, 0, 0)
    End With
End Sub
