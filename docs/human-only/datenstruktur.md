Es muss zuerst festgelegt werden, was ein Charakter ausmacht, was er zugewiesen bekommen kann

Items : 
- Wo kann ein Character überall verstauen.
- Items können unterschiedliche Attribute verändern. Attribute sind jederzeit unklar. BEsitzt ein Character das Attribut, das durch das Item verändert wird, werden dessen Werte angepasst. Andernfalls wirkt sich die attributänderung der items nicht aus


===== Ki Strukturvorschlag für PocketBase

attribute_definitions   
key, label, type (select: number/text/bool), min, max, order, module

characters              
name, …

character_attributes    
character → characters, definition → attribute_definitions, value (json) UNIQUE(character, definition)


item_definitions
name, description, module

character_items
character → characters, item → item_definitions, quantity